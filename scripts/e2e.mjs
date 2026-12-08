import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const explicitBase = process.env.E2E_BASE_URL;
const port = process.env.E2E_PORT ?? "3100";
const base = explicitBase ?? `http://localhost:${port}`;

let server = null;
let passed = 0;
const createdEmails = [];

function assert(condition, message) {
  if (!condition) throw new Error(message);
  passed += 1;
  console.log(`  OK  ${message}`);
}

function decodeHtml(value) {
  return value
    .replaceAll("&quot;", '"')
    .replaceAll("&#x27;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
}

function createClient() {
  let cookie = "";

  function storeCookie(res) {
    const rows = res.headers.getSetCookie?.() ?? [];
    for (const row of rows) {
      const pair = row.split(";")[0];
      if (pair.startsWith("ow_session=")) cookie = pair;
    }
  }

  async function request(path, init = {}) {
    const res = await fetch(base + path, {
      ...init,
      headers: {
        cookie,
        origin: base,
        referer: base + path,
        ...(init.headers ?? {}),
      },
      redirect: "manual",
    });
    storeCookie(res);
    return {
      status: res.status,
      location: res.headers.get("location"),
      text: await res.text(),
    };
  }

  return {
    get: (path) => request(path),
    post: (path, hidden, fields) => {
      const body = new FormData();
      for (const [key, value] of hidden) body.append(key, value);
      // set() menimpa nilai hidden dengan nama yang sama (mis. guestId)
      for (const [key, value] of Object.entries(fields)) body.set(key, value);
      return request(path, { method: "POST", body });
    },
    hasSession: () => Boolean(cookie),
  };
}

function extractForm(html, markers) {
  const forms = [...html.matchAll(/<form\b[\s\S]*?<\/form>/g)].map((m) => m[0]);
  const form = forms.find((item) =>
    markers.every((marker) => item.includes(marker))
  );
  if (!form) {
    throw new Error(`Form dengan penanda ${markers.join(", ")} tidak ditemukan`);
  }

  const hidden = [];
  for (const match of form.matchAll(/<input\b[^>]*>/g)) {
    const tag = match[0];
    const name = tag.match(/\bname="([^"]*)"/)?.[1];
    const value = tag.match(/\bvalue="([^"]*)"/)?.[1] ?? "";
    const type = tag.match(/\btype="([^"]*)"/)?.[1];
    if (name && (type === "hidden" || name.startsWith("$ACTION"))) {
      hidden.push([decodeHtml(name), decodeHtml(value)]);
    }
  }
  return hidden;
}

async function isServerUp() {
  try {
    const res = await fetch(`${base}/`, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}

async function startServer() {
  console.log(`Menjalankan Next.js dev di ${base} ...`);
  server = spawn("npm", ["run", "dev"], {
    env: { ...process.env, PORT: port },
    detached: true,
    stdio: "ignore",
  });

  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    if (await isServerUp()) {
      console.log("Server siap.\n");
      return;
    }
    await sleep(1000);
  }
  throw new Error("Server tidak siap dalam 90 detik.");
}

function stopServer() {
  if (!server?.pid) return;
  try {
    process.kill(-server.pid, "SIGTERM");
  } catch {
    // Server sudah berhenti.
  }
  server = null;
}

async function register(client, name, email) {
  createdEmails.push(email);
  const page = await client.get("/register");
  assert(page.status === 200, "halaman register terbuka");

  const result = await client.post(
    "/register",
    extractForm(page.text, ['name="email"', 'type="password"']),
    { name, email, password: "password123" }
  );
  assert(client.hasSession(), `sesi login dibuat untuk ${name}`);
  assert(
    result.status === 303 || result.status === 200,
    `registrasi ${name} diproses`
  );
}

async function createInvitation(client, slug, coupleName) {
  const page = await client.get("/dashboard/undangan");
  assert(page.status === 200, `dashboard undangan ${coupleName} terbuka`);

  const result = await client.post(
    "/dashboard/undangan",
    extractForm(page.text, ['name="coupleName"']),
    {
      coupleName,
      title: "Undangan Pernikahan",
      slug,
      eventDate: "2026-12-31",
      eventTime: "10:00",
      location: "Gedung Serbaguna, Jakarta",
      mapsUrl: "https://maps.google.com/?q=jakarta",
      message: "Kami menantikan kehadiran Anda.",
      isPublished: "on",
    }
  );
  assert(
    result.status === 303 || result.status === 200,
    `undangan ${coupleName} disimpan`
  );

  const invitation = await prisma.invitation.findUnique({ where: { slug } });
  assert(Boolean(invitation?.isPublished), `undangan ${coupleName} berstatus publik`);
  return invitation;
}

async function addGuest(client, name, quota = 2) {
  const page = await client.get("/dashboard/tamu");
  assert(page.status === 200, `halaman tamu ${name} terbuka`);

  const result = await client.post(
    "/dashboard/tamu",
    extractForm(page.text, ['name="quota"', "Tambah tamu"]),
    { name, phone: "08123456789", quota: String(quota), note: "Data uji" }
  );
  assert(
    result.status === 303 || result.status === 200,
    `tamu ${name} ditambahkan`
  );

  const guest = await prisma.guest.findFirst({ where: { name } });
  assert(Boolean(guest?.token), `token unik tamu ${name} dibuat`);
  return guest;
}

async function submitRsvp(client, path, payload) {
  const page = await client.get(path);
  assert(page.status === 200, "halaman undangan personal terbuka");
  assert(page.text.includes('name="status"'), "form RSVP tampil");

  return client.post(
    path,
    extractForm(page.text, ['name="status"', 'name="token"']),
    payload
  );
}

async function main() {
  if (explicitBase) {
    if (!(await isServerUp())) {
      throw new Error(`Server di ${explicitBase} tidak dapat diakses.`);
    }
  } else {
    if (!(await isServerUp())) await startServer();
  }

  const run = `e2e-${Date.now()}`;
  const emailA = `${run}-a@example.com`;
  const emailB = `${run}-b@example.com`;
  const slugA = `${run}-tenant-a`;
  const slugB = `${run}-tenant-b`;

  console.log("\n[1] Registrasi & undangan dua tenant");
  const clientA = createClient();
  const clientB = createClient();
  await register(clientA, "Tenant A", emailA);
  await register(clientB, "Tenant B", emailB);

  const invitationA = await createInvitation(clientA, slugA, "Tenant A & Pasangan");
  await createInvitation(clientB, slugB, "Tenant B & Pasangan");

  console.log("\n[2] B tidak bisa memakai slug milik A");
  const bInvitationPage = await clientB.get("/dashboard/undangan");
  const duplicateSlug = await clientB.post(
    "/dashboard/undangan",
    extractForm(bInvitationPage.text, ['name="coupleName"']),
    {
      coupleName: "Tenant B & Pasangan",
      title: "Undangan Pernikahan",
      slug: slugA,
      eventDate: "2026-12-31",
      eventTime: "10:00",
      location: "Gedung Serbaguna, Jakarta",
      mapsUrl: "",
      message: "",
      isPublished: "on",
    }
  );
  assert(
    duplicateSlug.text.includes("Slug sudah digunakan"),
    "slug milik tenant lain ditolak"
  );
  const bInvitation = await prisma.invitation.findUnique({
    where: { userId: (await prisma.user.findUnique({ where: { email: emailB } })).id },
  });
  assert(bInvitation?.slug === slugB, "slug undangan B tidak berubah");

  console.log("\n[3] Tamu & RSVP tenant A");
  const guestA = await addGuest(clientA, "Tamu Tenant A");
  await addGuest(clientB, "Tamu Tenant B");

  const personalPathA = `/u/${slugA}?t=${guestA.token}`;
  await submitRsvp(clientA, personalPathA, {
    status: "hadir",
    pax: "2",
    message: "Pesan rahasia tenant A",
  });
  const rsvpA = await prisma.rsvp.findUnique({ where: { guestId: guestA.id } });
  assert(
    rsvpA?.status === "hadir" && rsvpA.pax === 2,
    "RSVP tenant A tersimpan"
  );

  const overQuota = await submitRsvp(clientA, personalPathA, {
    status: "hadir",
    pax: "99",
    message: "Melebihi kuota",
  });
  assert(
    overQuota.text.includes("melebihi kuota"),
    "jumlah hadir melebihi kuota ditolak"
  );
  const stillTwo = await prisma.rsvp.findUnique({ where: { guestId: guestA.id } });
  assert(stillTwo?.pax === 2, "RSVP lama tidak berubah setelah validasi gagal");

  const update = await submitRsvp(clientA, personalPathA, {
    status: "tidak_hadir",
    pax: "0",
    message: "Maaf tidak bisa hadir.",
  });
  assert(update.status === 200, "RSVP dapat diperbarui lewat link yang sama");
  const updated = await prisma.rsvp.findUnique({ where: { guestId: guestA.id } });
  assert(
    updated?.status === "tidak_hadir" && updated.pax === 0,
    "perubahan RSVP tersimpan"
  );

  console.log("\n[4] Isolasi data antar-tenant");
  const dashboardB = await clientB.get("/dashboard");
  assert(
    !dashboardB.text.includes("Pesan rahasia tenant A"),
    "dashboard B tidak menampilkan RSVP tenant A"
  );
  const dashboardA = await clientA.get("/dashboard");
  assert(
    dashboardA.text.includes("Maaf tidak bisa hadir."),
    "dashboard A menampilkan RSVP miliknya"
  );

  const tamuPageB = await clientB.get("/dashboard/tamu");
  const maliciousUpdate = await clientB.post(
    "/dashboard/tamu",
    extractForm(tamuPageB.text, ['name="guestId"', 'name="name"']),
    {
      guestId: guestA.id,
      name: "TAMU DIRETAS",
      phone: "",
      quota: "1",
      note: "",
    }
  );
  assert(
    maliciousUpdate.text.includes("Data tamu tidak ditemukan"),
    "B ditolak saat mengubah tamu A"
  );

  const guestAAfter = await prisma.guest.findUnique({ where: { id: guestA.id } });
  assert(
    guestAAfter?.name === "Tamu Tenant A" && guestAAfter.quota === 2,
    "data tamu A tidak berubah setelah percobaan B"
  );
  const guestBAfter = await prisma.guest.findFirst({
    where: { name: "Tamu Tenant B" },
  });
  assert(Boolean(guestBAfter), "data tamu B tetap utuh");

  const maliciousDelete = await clientB.post(
    "/dashboard/tamu",
    extractForm(tamuPageB.text, ['name="guestId"', "Hapus tamu"]),
    { guestId: guestA.id }
  );
  assert(
    maliciousDelete.status === 303,
    "permintaan hapus lintas-tenant diproses sebagai redirect"
  );
  assert(
    Boolean(await prisma.guest.findUnique({ where: { id: guestA.id } })),
    "tamu A tidak terhapus oleh B"
  );
  assert(
    Boolean(await prisma.guest.findUnique({ where: { id: guestBAfter.id } })),
    "tamu B tidak ikut terhapus"
  );

  console.log("\n[5] Token invalid & token lintas-undangan");
  const invalidToken = await clientA.get(`/u/${slugA}?t=token-palsu`);
  assert(invalidToken.status === 200, "token invalid tidak menyebabkan error");
  assert(!invalidToken.text.includes('name="status"'), "token invalid tidak membuka form RSVP");
  assert(
    !invalidToken.text.includes("Tamu Tenant A"),
    "token invalid tidak membocorkan nama tamu"
  );

  const crossToken = await clientB.get(`/u/${slugB}?t=${guestA.token}`);
  assert(crossToken.status === 200, "token lintas-undangan tetap bisa membuka halaman");
  assert(
    !crossToken.text.includes("Tamu Tenant A"),
    "token A tidak berlaku di undangan B"
  );
  assert(
    !crossToken.text.includes('name="status"'),
    "token lintas-undangan tidak membuka form RSVP"
  );

  console.log("\n[6] Data tanpa token");
  const publicPage = await clientA.get(`/u/${slugA}`);
  assert(publicPage.status === 200, "undangan publik tanpa token terbuka");
  assert(
    publicPage.text.includes("RSVP hanya tersedia melalui link personal"),
    "undangan umum tetap menampilkan informasi RSVP personal"
  );

  assert(Boolean(invitationA), "undangan A tetap konsisten");

  console.log(`\nSelesai: ${passed} pemeriksaan lulus.`);
}

try {
  await main();
} catch (error) {
  console.error(`\nGAGAL: ${error.message}`);
  process.exitCode = 1;
} finally {
  if (createdEmails.length) {
    await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
    console.log("Data uji dibersihkan.");
  }
  await prisma.$disconnect();
  stopServer();
}
