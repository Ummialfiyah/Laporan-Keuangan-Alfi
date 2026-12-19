import { chromium } from "playwright-core";

const BASE = process.env.E2E_BASE ?? "http://localhost:3000";
const results = [];
let failed = 0;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function step(name, fn) {
  try {
    await fn();
    results.push(`PASS  ${name}`);
    console.log(`PASS  ${name}`);
  } catch (error) {
    failed += 1;
    results.push(`FAIL  ${name} :: ${error.message}`);
    console.log(`FAIL  ${name} :: ${error.message.split("\n")[0]}`);
  }
}

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});

const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  acceptDownloads: true,
});
const page = await context.newPage();
page.on("pageerror", (error) => console.log("PAGEERROR:", error.message));

async function waitHydrated() {
  await page.waitForFunction(
    () => {
      const el = document.querySelector("header a, main a, main button, main input");
      return el && Object.keys(el).some((key) => key.startsWith("__reactProps"));
    },
    { timeout: 20000 },
  );
}

async function goto(path) {
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle", timeout: 60000 });
  await waitHydrated();
}

// ---------------- Home ----------------
await step("Home: 6 kartu fitur tanpa pill admin", async () => {
  await goto("/");
  const expected = [
    [/Input Alur Dana/i, "/input-koin"],
    [/Input Penggunaan Dana/i, "/mobil-amanat"],
    [/Rencana Pembelian/i, "/perolehan-koin"],
    [/Wishlist-ku/i, "/naja-media"],
    [/Dana Tabungan/i, "/rekap-penggunaan-mobil"],
    [/Rekap Laporan/i, "/laporan-perolehan-koin"],
  ];
  for (const [pattern, href] of expected) {
    const link = page.locator(`a[href="${href}"]`).first();
    assert((await link.count()) > 0, `Tautan ${href} tidak ditemukan`);
    const text = await link.getAttribute("aria-label");
    const title = await link.getAttribute("title");
    const content = `${text ?? ""} ${title ?? ""}`;
    assert(pattern.test(content), `Label ${href} tidak cocok: ${content}`);
  }
  assert((await page.locator('a[href="/admin"]').count()) === 0, "Pill admin masih tampil di beranda");
});

await step("Home: klik kartu menuju halaman fitur", async () => {
  await page.locator('a[href="/input-koin"]').first().click();
  await page.waitForURL("**/input-koin");
  await waitHydrated();
});

await step("Header: brand baru tanpa logo NU", async () => {
  const siteHeader = page.locator("header.no-print");
  const headerText = await siteHeader.innerText();
  assert(headerText.includes("Keuangan Alfi"), "Brand Keuangan Alfi tidak ada di header");
  assert(headerText.includes("Laporan Keuangan Pribadi"), "Tagline baru tidak ada di header");
  assert(headerText.includes("Alur Dana"), "Label navbar baru tidak ada di header");
  assert(!headerText.includes("Mobil Amanat"), "Label navbar lama masih tampil");
  assert((await siteHeader.locator("img").count()) === 0, "Header masih memuat gambar/logo");
  assert((await page.locator('img[src*="logo-nu"]').count()) === 0, "Logo NU masih dimuat");
});

// ---------------- Input Alur Dana ----------------
await step("Input Alur Dana: validasi form kosong", async () => {
  await page.getByRole("button", { name: /Simpan Dana Masuk/ }).click();
  await page.waitForTimeout(250);
  assert(
    (await page.locator('form [aria-invalid="true"]').count()) >= 2,
    "Kolom invalid tidak ditandai",
  );
  assert(await page.locator("#field-title-error").isVisible(), "Pesan error keterangan tidak tampil");
});

await step("Input Alur Dana: simpan dana masuk baru", async () => {
  await page.locator("#field-title").fill("Freelance desain poster");
  await page.locator("#field-category").selectOption("Usaha");
  await page.locator("#field-amount").fill("");
  await page.locator("#field-amount").pressSequentially("300000");
  await page.getByRole("radio", { name: /E-Wallet/ }).click();
  await page.locator("#field-note").fill("Proyek pengujian otomatis.");
  const formatted = await page.locator("#field-amount").inputValue();
  assert(formatted === "300.000", `Format nominal salah: ${formatted}`);
  await page.getByRole("button", { name: /Simpan Dana Masuk/ }).click();
  await page.waitForSelector("text=TRX-029", { timeout: 5000 });
  assert(
    await page.getByText("Dana masuk tersimpan").first().isVisible(),
    "Banner sukses tidak tampil",
  );
  assert((await page.locator("#field-title").inputValue()) === "", "Form tidak direset");
  const asideText = await page.locator("aside").innerText();
  assert(asideText.includes("Rp 500.000"), `Ringkasan hari ini tidak update: ${asideText.slice(0, 200)}`);
  assert(asideText.includes("2 transaksi dana masuk hari ini"), "Jumlah transaksi hari ini salah");
});

await step("Input Alur Dana: hapus transaksi dari riwayat", async () => {
  await page.getByRole("button", { name: "Hapus transaksi Freelance desain poster" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  assert((await dialog.innerText()).includes("Hapus transaksi dana masuk?"), "Judul konfirmasi salah");
  await dialog.getByRole("button", { name: /^Ya, hapus$/ }).click();
  await dialog.waitFor({ state: "detached" });
  await page.waitForTimeout(300);
  const asideText = await page.locator("aside").innerText();
  assert(asideText.includes("Rp 200.000"), "Ringkasan tidak kembali setelah hapus");
  assert(!asideText.includes("Freelance desain poster"), "Transaksi terhapus masih tampil");
});

// ---------------- Input Penggunaan Dana ----------------
await step("Input Penggunaan Dana: data awal & validasi form", async () => {
  await goto("/mobil-amanat");
  const initialAside = await page.locator("aside").innerText();
  assert(initialAside.includes("Rp 135.000"), "Ringkasan pengeluaran hari ini salah");
  assert(initialAside.includes("Sisa anggaran Rp 3.015.000"), "Sisa anggaran tidak tampil");
  await page.getByRole("button", { name: /Simpan Pengeluaran/ }).click();
  await page.waitForTimeout(250);
  assert(
    (await page.locator('form [aria-invalid="true"]').count()) >= 2,
    "Kolom invalid tidak ditandai",
  );
  assert(await page.locator("#field-title-error").isVisible(), "Pesan error nama pengeluaran tidak tampil");
});

await step("Input Penggunaan Dana: simpan pengeluaran baru", async () => {
  await page.locator("#field-title").fill("Parkir & tol");
  await page.getByRole("radio", { name: /Transportasi/ }).click();
  await page.locator("#field-amount").fill("");
  await page.locator("#field-amount").pressSequentially("45000");
  const formatted = await page.locator("#field-amount").inputValue();
  assert(formatted === "45.000", `Format nominal salah: ${formatted}`);
  await page.getByRole("button", { name: /Simpan Pengeluaran/ }).click();
  await page.waitForSelector("text=TRX-029", { timeout: 5000 });
  assert(
    await page.getByText("Pengeluaran tersimpan").first().isVisible(),
    "Banner sukses tidak tampil",
  );
  const asideText = await page.locator("aside").innerText();
  assert(asideText.includes("Rp 180.000"), `Pengeluaran hari ini tidak update: ${asideText.slice(0, 200)}`);
  assert(asideText.includes("3 transaksi pengeluaran hari ini"), "Jumlah transaksi hari ini salah");
});

await step("Input Penggunaan Dana: hapus transaksi dari riwayat", async () => {
  await page.getByRole("button", { name: "Hapus transaksi Parkir & tol" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await dialog.getByRole("button", { name: /^Ya, hapus$/ }).click();
  await dialog.waitFor({ state: "detached" });
  await page.waitForTimeout(300);
  const asideText = await page.locator("aside").innerText();
  assert(asideText.includes("Rp 135.000"), "Ringkasan tidak kembali setelah hapus");
});

// ---------------- Rencana Pembelian ----------------
await step("Rencana Pembelian: data awal & statistik", async () => {
  await goto("/perolehan-koin");
  const mainText = await page.locator("main").innerText();
  assert(mainText.includes("Rp 50.000.000"), "Total estimasi awal salah");
  assert(mainText.includes("Rp 19.400.000"), "Dana terkumpul awal salah");
  assert(mainText.includes("Menampilkan 6 dari 6 rencana pembelian"), "Jumlah rencana awal salah");
  const tabs = await page.getByRole("tab").allInnerTexts();
  const normalized = tabs.map((t) => t.replace(/\s+/g, " ").trim());
  assert(normalized.includes("Direncanakan 2"), `Tab Direncanakan salah: ${normalized.join(" | ")}`);
  assert(normalized.includes("Terealisasi 1"), `Tab Terealisasi salah: ${normalized.join(" | ")}`);
});

await step("Rencana Pembelian: tambah rencana baru dengan validasi", async () => {
  await page.getByRole("button", { name: "Tambah Rencana" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await dialog.getByRole("button", { name: "Simpan Rencana" }).click();
  await page.waitForTimeout(200);
  assert(
    (await dialog.locator('[aria-invalid="true"]').count()) >= 2,
    "Validasi rencana tidak berjalan",
  );
  await dialog.locator("#plan-name").fill("Kulkas dua pintu");
  await dialog.locator("#plan-form-category").selectOption("Rumah Tangga");
  await dialog.locator("#plan-priority").selectOption("Tinggi");
  await dialog.locator("#plan-targetAmount").fill("4000000");
  await dialog.locator("#plan-savedAmount").fill("1000000");
  await dialog.locator("#plan-targetDate").fill("2027-01-31");
  await dialog.getByRole("button", { name: "Simpan Rencana" }).click();
  await dialog.waitFor({ state: "detached" });
  await page.waitForSelector("text=Menampilkan 7 dari 7 rencana pembelian", { timeout: 5000 });
  const mainText = await page.locator("main").innerText();
  assert(mainText.includes("Kulkas dua pintu"), "Rencana baru tidak tampil");
  assert(mainText.includes("Rp 54.000.000"), "Total estimasi tidak bertambah");
});

await step("Rencana Pembelian: tambah dana hingga target tercapai", async () => {
  const card = page.locator("article", { hasText: "Kulkas dua pintu" });
  await card.getByRole("button", { name: "Tambah Dana" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await dialog.getByRole("button", { name: "Tambah Dana" }).click();
  await page.waitForTimeout(200);
  assert(
    (await dialog.innerText()).includes("Nominal setoran minimal Rp 1.000."),
    "Validasi nominal setoran tidak jalan",
  );
  await dialog.getByRole("button", { name: "Sisa kekurangan" }).click();
  const fundValue = await dialog.locator("#plan-fund-amount").inputValue();
  assert(fundValue === "3.000.000", `Sisa kekurangan salah: ${fundValue}`);
  await dialog.getByRole("button", { name: "Tambah Dana" }).click();
  await dialog.waitFor({ state: "detached" });
  await page.waitForTimeout(350);
  const cardText = await card.innerText();
  assert(cardText.includes("Target tercapai"), "Status target tidak tercapai");
  assert(cardText.includes("Terealisasi"), "Badge Terealisasi tidak tampil");
  const mainText = await page.locator("main").innerText();
  assert(mainText.includes("Rp 23.400.000"), "Dana terkumpul total tidak update");
  assert(mainText.includes("2 rencana"), "Jumlah rencana terealisasi salah");
});

await step("Rencana Pembelian: ubah status rencana", async () => {
  await page.getByLabel("Status rencana Smartphone baru").selectOption("Ditunda");
  await page.waitForTimeout(250);
  const tabs = await page.getByRole("tab").allInnerTexts();
  const normalized = tabs.map((t) => t.replace(/\s+/g, " ").trim());
  assert(normalized.includes("Ditunda 2"), `Tab Ditunda salah: ${normalized.join(" | ")}`);
  assert(normalized.includes("Direncanakan 1"), `Tab Direncanakan salah: ${normalized.join(" | ")}`);
});

await step("Rencana Pembelian: hapus rencana", async () => {
  await page.getByRole("button", { name: "Hapus rencana Kulkas dua pintu" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await dialog.getByRole("button", { name: /^Ya, hapus$/ }).click();
  await dialog.waitFor({ state: "detached" });
  await page.waitForTimeout(300);
  const mainText = await page.locator("main").innerText();
  assert(!mainText.includes("Kulkas dua pintu"), "Rencana terhapus masih tampil");
  assert(mainText.includes("Menampilkan 6 dari 6 rencana pembelian"), "Jumlah rencana tidak kembali 6");
});

await step("Rencana Pembelian: filter status, pencarian, kategori", async () => {
  await page.getByRole("tab", { name: /^Dicicil/ }).click();
  await page.waitForTimeout(250);
  assert(
    (await page.locator("main").innerText()).includes("Menampilkan 2 dari 6 rencana pembelian"),
    "Filter status Dicicil salah",
  );
  await page.locator("#plan-search").fill("laptop");
  await page.waitForTimeout(250);
  assert(
    (await page.locator("main").innerText()).includes("Menampilkan 1 dari 6 rencana pembelian"),
    "Pencarian rencana salah",
  );
  await page.getByRole("tab", { name: /^Semua/ }).click();
  await page.locator("#plan-search").fill("");
  await page.waitForTimeout(250);
  await page.locator("#plan-category").selectOption("Kendaraan");
  await page.waitForTimeout(250);
  assert(
    (await page.locator("main").innerText()).includes("Menampilkan 1 dari 6 rencana pembelian"),
    "Filter kategori rencana salah",
  );
  await page.locator("#plan-category").selectOption("Semua");
  await page.waitForTimeout(200);
});

// ---------------- Wishlist-ku ----------------
await step("Wishlist-ku: data awal, muat lebih banyak, filter", async () => {
  await goto("/naja-media");
  const mainText = await page.locator("main").innerText();
  assert(mainText.includes("Rp 10.470.000"), "Total estimasi harga awal salah");
  assert(mainText.includes("Menampilkan 6 dari 10 item wishlist"), "Jumlah item awal salah");
  assert((await page.locator("main article").count()) === 6, "Awal harusnya 6 kartu wishlist");
  await page.getByRole("button", { name: /Muat Lebih Banyak/ }).click();
  await page.waitForTimeout(250);
  assert((await page.locator("main article").count()) === 10, "Setelah muat lebih harusnya 10 kartu");
  assert((await page.getByRole("button", { name: /Muat Lebih Banyak/ }).count()) === 0, "Tombol muat lebih masih tampil");

  await page.getByRole("tab", { name: /^Diinginkan/ }).click();
  await page.waitForTimeout(250);
  assert(
    (await page.locator("main").innerText()).includes("Menampilkan 6 dari 6 item wishlist"),
    "Filter Diinginkan salah",
  );
  await page.getByRole("tab", { name: /^Semua/ }).click();
  await page.waitForTimeout(250);
  assert(
    (await page.locator("main").innerText()).includes("Menampilkan 6 dari 10 item wishlist"),
    "Filter Semua tidak mereset tampilan",
  );

  await page.locator("#wishlist-search").fill("headphone");
  await page.waitForTimeout(250);
  assert(
    (await page.locator("main").innerText()).includes("Menampilkan 1 dari 1 item wishlist"),
    "Pencarian wishlist salah",
  );
  await page.locator("#wishlist-search").fill("");
  await page.waitForTimeout(250);

  await page.locator("#wishlist-sort").selectOption("tertinggi");
  await page.waitForTimeout(250);
  assert(
    (await page.locator("main article").first().innerText()).includes("Smartwatch seri terbaru"),
    "Urutan harga tertinggi salah",
  );
  await page.locator("#wishlist-sort").selectOption("terbaru");
  await page.waitForTimeout(250);
  assert(
    (await page.locator("main article").first().innerText()).includes("Headphone noise cancelling"),
    "Urutan terbaru salah",
  );
});

await step("Wishlist-ku: tambah, ubah status, hapus item", async () => {
  await page.getByRole("button", { name: "Tambah Item" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await dialog.getByRole("button", { name: "Simpan Item" }).click();
  await page.waitForTimeout(200);
  assert(
    (await dialog.locator('[aria-invalid="true"]').count()) >= 2,
    "Validasi item wishlist tidak berjalan",
  );
  await dialog.locator("#wishlist-name").fill("Keyboard mekanik");
  await dialog.locator("#wishlist-form-category").selectOption("Elektronik");
  await dialog.locator("#wishlist-price").fill("850000");
  await dialog.locator("#wishlist-priority").selectOption("Sedang");
  await dialog.locator("#wishlist-store").fill("Marketplace");
  await dialog.getByRole("button", { name: "Simpan Item" }).click();
  await dialog.waitFor({ state: "detached" });
  await page.waitForSelector("text=Keyboard mekanik", { timeout: 5000 });
  let mainText = await page.locator("main").innerText();
  assert(mainText.includes("Rp 11.320.000"), "Total estimasi harga tidak bertambah");
  assert(mainText.includes("11 item"), "Jumlah item tidak bertambah");

  await page.getByLabel("Status wishlist Keyboard mekanik").selectOption("Sudah Dibeli");
  await page.waitForTimeout(250);
  assert(
    (await page.getByLabel("Status wishlist Keyboard mekanik").inputValue()) === "Sudah Dibeli",
    "Status wishlist tidak berubah",
  );

  await page.getByRole("button", { name: "Hapus item Keyboard mekanik" }).click();
  await dialog.waitFor();
  await dialog.getByRole("button", { name: /^Ya, hapus$/ }).click();
  await dialog.waitFor({ state: "detached" });
  await page.waitForTimeout(300);
  mainText = await page.locator("main").innerText();
  assert(mainText.includes("Rp 10.470.000"), "Total estimasi harga tidak kembali");
  assert(!mainText.includes("Keyboard mekanik"), "Item terhapus masih tampil");
});

// ---------------- Dana Tabungan ----------------
await step("Dana Tabungan: data awal & statistik", async () => {
  await goto("/rekap-penggunaan-mobil");
  const mainText = await page.locator("main").innerText();
  assert(mainText.includes("Rp 29.950.000"), "Total saldo tabungan awal salah");
  assert(mainText.includes("Rp 85.000.000"), "Total target awal salah");
  assert(mainText.includes("Menampilkan 5 dari 5 tujuan tabungan"), "Jumlah tujuan awal salah");
  const tabs = await page.getByRole("tab").allInnerTexts();
  const normalized = tabs.map((t) => t.replace(/\s+/g, " ").trim());
  assert(normalized.includes("Berjalan 5"), `Tab Berjalan salah: ${normalized.join(" | ")}`);
});

await step("Dana Tabungan: tambah tujuan tabungan baru", async () => {
  await page.getByRole("button", { name: "Tambah Tujuan" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await dialog.getByRole("button", { name: "Simpan Tujuan" }).click();
  await page.waitForTimeout(200);
  assert(
    (await dialog.locator('[aria-invalid="true"]').count()) >= 2,
    "Validasi tujuan tabungan tidak berjalan",
  );
  await dialog.locator("#savings-name").fill("Dana liburan keluarga");
  await dialog.locator("#savings-form-category").selectOption("Rencana");
  await dialog.locator("#savings-targetDate").fill("2027-09-30");
  await dialog.locator("#savings-targetAmount").fill("5000000");
  await dialog.locator("#savings-currentAmount").fill("1000000");
  await dialog.locator("#savings-notes").fill("Tabungan bersama.");
  await dialog.getByRole("button", { name: "Simpan Tujuan" }).click();
  await dialog.waitFor({ state: "detached" });
  await page.waitForSelector("text=Menampilkan 6 dari 6 tujuan tabungan", { timeout: 5000 });
  const mainText = await page.locator("main").innerText();
  assert(mainText.includes("Rp 30.950.000"), "Total saldo tabungan tidak bertambah");
  assert(mainText.includes("Rp 90.000.000"), "Total target tabungan tidak bertambah");
});

await step("Dana Tabungan: setor dana hingga target tercapai", async () => {
  const card = page.locator("article", { hasText: "Dana liburan keluarga" });
  await card.getByRole("button", { name: "Setor Dana" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await dialog.getByRole("button", { name: "Setor Dana" }).click();
  await page.waitForTimeout(200);
  assert(
    (await dialog.innerText()).includes("Nominal setoran minimal Rp 1.000."),
    "Validasi nominal setoran tidak jalan",
  );
  await dialog.getByRole("button", { name: "Sisa target" }).click();
  const depositValue = await dialog.locator("#deposit-amount").inputValue();
  assert(depositValue === "4.000.000", `Sisa target salah: ${depositValue}`);
  await dialog.getByRole("button", { name: "Setor Dana" }).click();
  await dialog.waitFor({ state: "detached" });
  await page.waitForTimeout(350);
  const cardText = await card.innerText();
  assert(cardText.includes("Tercapai"), "Badge Tercapai tidak tampil");
  assert(cardText.includes("Target tercapai"), "Status target tidak tercapai");
  const tabs = await page.getByRole("tab").allInnerTexts();
  const normalized = tabs.map((t) => t.replace(/\s+/g, " ").trim());
  assert(normalized.includes("Tercapai 1"), `Tab Tercapai salah: ${normalized.join(" | ")}`);
});

await step("Dana Tabungan: filter progres & hapus tujuan", async () => {
  await page.getByRole("tab", { name: /^Tercapai/ }).click();
  await page.waitForTimeout(250);
  assert(
    (await page.locator("main").innerText()).includes("Menampilkan 1 dari 6 tujuan tabungan"),
    "Filter Tercapai salah",
  );
  await page.getByRole("tab", { name: /^Semua/ }).click();
  await page.waitForTimeout(250);
  await page.getByRole("button", { name: "Hapus tujuan Dana liburan keluarga" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await dialog.getByRole("button", { name: /^Ya, hapus$/ }).click();
  await dialog.waitFor({ state: "detached" });
  await page.waitForTimeout(300);
  const mainText = await page.locator("main").innerText();
  assert(mainText.includes("Menampilkan 5 dari 5 tujuan tabungan"), "Jumlah tujuan tidak kembali 5");
  assert(mainText.includes("Rp 29.950.000"), "Total saldo tabungan tidak kembali");
});

// ---------------- Rekap Laporan ----------------
await step("Rekap Laporan: data awal & filter periode/jenis/kategori", async () => {
  await goto("/laporan-perolehan-koin");
  const report = page.locator('article[aria-label="Dokumen rekap laporan keuangan"]');
  await report.waitFor({ timeout: 8000 });
  let text = await report.innerText();
  assert(text.includes("KEUANGAN ALFI"), "Brand dokumen laporan tidak ada");
  assert(text.includes("Rp 43.650.000"), "Total pemasukan awal salah");
  assert(text.includes("Rp 8.545.000"), "Total pengeluaran awal salah");
  assert(text.includes("Rp 35.105.000"), "Arus kas bersih awal salah");
  assert(text.includes("28 transaksi"), "Jumlah transaksi laporan salah");

  await page.locator("#report-period").selectOption("2026-12");
  await page.waitForTimeout(250);
  text = await report.innerText();
  assert(text.includes("Desember 2026"), "Periode laporan tidak berubah");
  assert(text.includes("Rp 9.050.000"), "Pemasukan Desember salah");
  assert(text.includes("Rp 1.985.000"), "Pengeluaran Desember salah");
  assert(text.includes("Rp 7.065.000"), "Arus kas bersih Desember salah");
  assert(text.includes("11 transaksi"), "Jumlah transaksi Desember salah");

  await page.locator("#report-type").selectOption("Pengeluaran");
  await page.waitForTimeout(250);
  text = await report.innerText();
  assert(text.includes("Makan siang & kopi"), "Rincian pengeluaran tidak tampil");
  assert(!text.includes("Gaji Desember 2026"), "Pemasukan masih tampil saat filter Pengeluaran");

  await page.locator("#report-category").selectOption("Makan & Minum");
  await page.waitForTimeout(250);
  text = await report.innerText();
  assert(text.includes("Rp 85.000"), "Total kategori Makan & Minum salah");
  assert(!text.includes("Belanja bulanan"), "Kategori lain masih tampil");
  await page.screenshot({ path: "artifacts/laporan-filtered.png" });

  await page.locator("#report-detail-toggle").uncheck();
  await page.waitForTimeout(250);
  text = await report.innerText();
  assert(!text.includes("C. Rincian Transaksi"), "Rincian transaksi tidak tersembunyi");
  assert(text.includes("A. Ringkasan Kategori Pengeluaran"), "Ringkasan kategori hilang");

  await page.getByRole("button", { name: /Reset pengaturan/ }).click();
  await page.waitForTimeout(250);
  text = await report.innerText();
  assert(text.includes("Rp 43.650.000"), "Reset pengaturan tidak mengembalikan total");
  assert(text.includes("C. Rincian Transaksi"), "Rincian transaksi tidak kembali");
});

await step("Rekap Laporan: cetak (stub window.print) & unduh CSV", async () => {
  await page.evaluate(() => {
    window.__printed = 0;
    window.print = () => {
      window.__printed += 1;
    };
  });
  await page.getByRole("button", { name: /Cetak Laporan/ }).click();
  await page.waitForTimeout(500);
  assert((await page.evaluate(() => window.__printed)) === 1, "window.print tidak terpanggil");
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 8000 }),
    page.getByRole("button", { name: /Unduh CSV/ }).click(),
  ]);
  assert(
    download.suggestedFilename() === "rekap-laporan-semua-2026-12-19.csv",
    `Nama file laporan salah: ${download.suggestedFilename()}`,
  );
});

// ---------------- Admin ----------------
await step("Admin: login form tampil tanpa logo NU & validasi kredensial salah", async () => {
  await goto("/admin");
  await page.waitForSelector("#admin-username", { timeout: 15000 });
  const bodyText = await page.locator("main").innerText();
  assert(bodyText.includes("Keuangan Alfi"), "Brand baru tidak tampil di halaman login");
  assert((await page.locator('img[src*="logo-nu"]').count()) === 0, "Logo NU masih tampil di login admin");
  await page.screenshot({ path: "artifacts/admin-login.png" });
  await page.locator("#admin-username").fill("salah");
  await page.locator("#admin-password").fill("salah");
  await page.getByRole("button", { name: /Masuk ke Panel/ }).click();
  await page.waitForSelector("#login-error", { timeout: 5000 });
  assert(await page.locator("#login-error").isVisible(), "Pesan login gagal tidak tampil");
});

await step("Admin: isi kredensial demo & login dashboard", async () => {
  await page.getByRole("button", { name: /Isi kredensial demo/ }).click();
  assert((await page.locator("#admin-username").inputValue()) === "Alfiyah", "Username demo tidak terisi");
  assert((await page.locator("#admin-password").inputValue()) === "alfi08", "Password demo tidak terisi");
  await page.getByRole("button", { name: /Masuk ke Panel/ }).click();
  await page.waitForSelector("text=Dasbor Admin", { timeout: 8000 });
  const mainText = await page.locator("main").innerText();
  assert(mainText.includes("Rp 9.050.000"), "Statistik pemasukan bulan ini salah");
  assert(mainText.includes("Rp 1.985.000"), "Statistik pengeluaran bulan ini salah");
  assert(mainText.includes("Rp 7.065.000"), "Statistik arus kas bersih salah");
  assert(mainText.includes("Rp 29.950.000"), "Statistik total dana tabungan salah");
  assert(mainText.includes("Reset Data Demo"), "Kartu reset tidak ada");
  await page.waitForTimeout(400);
  await page.screenshot({ path: "artifacts/admin-dashboard.png", fullPage: true });
});

await step("Admin: sesi bertahan setelah navigasi", async () => {
  await goto("/perolehan-koin");
  await goto("/admin");
  await page.waitForSelector("text=Dasbor Admin", { timeout: 10000 });
});

await step("Admin: reset data demo mengembalikan seed", async () => {
  await page.getByRole("button", { name: /^Reset Data Demo$/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await dialog.getByRole("button", { name: /Ya, reset data/ }).click();
  await dialog.waitFor({ state: "detached" });
  await page.waitForTimeout(400);
  await goto("/perolehan-koin");
  const status = await page.getByLabel("Status rencana Smartphone baru").inputValue();
  assert(status === "Direncanakan", `Status rencana tidak kembali ke seed: ${status}`);
  const tabs = await page.getByRole("tab").allInnerTexts();
  const normalized = tabs.map((t) => t.replace(/\s+/g, " ").trim());
  assert(normalized.includes("Direncanakan 2"), `Tab Direncanakan tidak kembali 2: ${normalized.join(" | ")}`);
});

await step("Admin: logout mengakhiri sesi", async () => {
  await goto("/admin");
  await page.waitForSelector("text=Dasbor Admin", { timeout: 10000 });
  await page.getByRole("button", { name: /^Keluar$/ }).click();
  await page.waitForSelector("#admin-username", { timeout: 8000 });
  assert((await page.locator('a[href="/admin"]').first().innerText()).includes("Masuk Admin"), "Pill admin tidak kembali");
});

await step("404: halaman tidak ditemukan", async () => {
  await goto("/tidak-ada");
  const body = await page.locator("main").innerText();
  assert(body.includes("404") && body.includes("Halaman tidak ditemukan"), "Konten 404 tidak tampil");
});

await context.close();

// ---------------- Mobile ----------------
const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
const mpage = await mobile.newPage();
mpage.on("pageerror", (error) => console.log("MOBILE PAGEERROR:", error.message));

async function mGoto(path) {
  await mpage.goto(`${BASE}${path}`, { waitUntil: "networkidle", timeout: 60000 });
  await mpage.waitForFunction(
    () => {
      const el = document.querySelector("header a, main a, main button, main input");
      return el && Object.keys(el).some((key) => key.startsWith("__reactProps"));
    },
    { timeout: 20000 },
  );
  await mpage.waitForTimeout(250);
}

await step("Mobile: home tampil rapi tanpa overflow", async () => {
  await mGoto("/");
  await mpage.screenshot({ path: "artifacts/home-mobile.png", fullPage: true });
  const overflow = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert(overflow <= 1, `Home overflow horizontal ${overflow}px`);
  const cards = await mpage.locator("main a[aria-label]").count();
  assert(cards >= 6, `Kartu fitur mobile kurang: ${cards}`);
});

await step("Mobile: menu navigasi buka/tutup & pindah halaman", async () => {
  await mGoto("/perolehan-koin");
  const toggle = mpage.getByRole("button", { name: "Buka menu navigasi" });
  await toggle.click();
  await mpage.waitForSelector("#mobile-nav");
  const links = await mpage.locator("#mobile-nav a").count();
  assert(links === 8, `Menu mobile harusnya 8 tautan (7 layanan + admin), dapat ${links}`);
  await mpage.locator('#mobile-nav a[href="/naja-media"]').click();
  await mpage.waitForURL("**/naja-media");
  await mpage.waitForTimeout(400);
  assert(
    (await mpage.locator('#mobile-nav a[href="/naja-media"]').count()) === 0 ||
      !(await mpage.locator("#mobile-nav").isVisible()),
    "Menu mobile tidak tertutup setelah navigasi",
  );
});

await step("Mobile: tidak ada overflow horizontal di semua halaman", async () => {
  for (const path of [
    "/input-koin",
    "/mobil-amanat",
    "/perolehan-koin",
    "/naja-media",
    "/rekap-penggunaan-mobil",
    "/laporan-perolehan-koin",
    "/admin",
    "/tidak-ada",
  ]) {
    await mGoto(path);
    const { scrollWidth, innerWidth } = await mpage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    assert(scrollWidth <= innerWidth + 1, `${path} overflow ${scrollWidth - innerWidth}px`);
  }
});

await step("Mobile: form dana masuk & modal wishlist", async () => {
  await mGoto("/input-koin");
  await mpage.screenshot({ path: "artifacts/input-mobile.png", fullPage: true });
  assert(await mpage.locator("#field-title").isVisible(), "Field keterangan tidak tampil di mobile");
  await mGoto("/naja-media");
  await mpage.getByRole("button", { name: "Tambah Item" }).first().click();
  const dialog = mpage.getByRole("dialog");
  await dialog.waitFor();
  await dialog.getByRole("button", { name: "Batal" }).click();
  await dialog.waitFor({ state: "detached" });
});

await mobile.close();
await browser.close();

console.log("\n===== SUMMARY =====");
console.log(`${results.length - failed}/${results.length} langkah lulus`);
if (failed > 0) {
  console.log(results.filter((line) => line.startsWith("FAIL")).join("\n"));
  process.exitCode = 1;
}
