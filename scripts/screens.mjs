import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const out = process.argv[2] ?? "docs/ux-reviews/shots";
const base = process.env.URL ?? "http://localhost:5173";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const errors = [];
for (const vp of [{ width: 360, height: 800 }, { width: 390, height: 844 }]) {
  const page = await browser.newPage({ viewport: vp });
  page.on("pageerror", (e) => errors.push(`${vp.width}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !/tts|404|Failed to load resource/.test(m.text()) && errors.push(`${vp.width} console: ${m.text()}`));
  const shot = (n, full = false) => page.screenshot({ path: `${out}/${vp.width}-${n}.png`, fullPage: full });
  const cont = () => page.getByRole("button", { name: /^(Continuar|Saltar|Ver mis 3 rumbos)$/ }).click();
  await page.goto(base);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(800);
  await shot("01-welcome");
  await page.getByPlaceholder(/apodo/).fill("Luna");
  await page.getByRole("button", { name: /Descubrir mis rumbos/ }).click();
  await page.getByRole("button", { name: /5.º de secundaria/ }).click();
  await page.waitForTimeout(400);
  await shot("02-grado");
  await cont();
  await page.getByRole("button", { name: "Trujillo" }).click();
  await cont();
  await page.waitForTimeout(400);
  await shot("03-swipe");
  for (let i = 0; i < 18; i++) {
    await page.getByRole("button", { name: i % 3 === 0 ? /^No$/ : /^Sí$/ }).click();
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(600);
  for (const [c, n] of [["Matemática", "AD"], ["Comunicación", "A"], ["Ciencia y Tecnología", "A"], ["Inglés", "B"], ["Arte y Cultura", "C"]])
    await page.getByRole("radiogroup", { name: `Nota en ${c}` }).getByRole("radio", { name: n, exact: true }).click();
  await shot("04-notas");
  await cont();
  await page.getByRole("button", { name: /^Universidad/ }).click();
  await cont();
  await page.getByRole("button", { name: /Particular/ }).click();
  await shot("05-gestion");
  await cont();
  await cont();
  await cont();
  await page.waitForTimeout(1200);
  await shot("06-results");
  await shot("06-results-full", true);
  await page.getByRole("button", { name: "Ver todo" }).first().click();
  await page.waitForTimeout(300);
  await shot("07-detail", true);
  await page.getByRole("tab", { name: /Vale la pena/ }).click();
  await shot("08-plata", true);
  await page.getByRole("tab", { name: /Dónde/ }).click();
  await shot("09-donde", true);
  await page.getByRole("button", { name: "Hablar con Rumbi" }).click();
  await page.getByRole("button", { name: "¿Y la plata?" }).click();
  await page.waitForTimeout(1500);
  await shot("10-rumbi");
  await page.getByRole("button", { name: "Cerrar chat" }).click();
  await page.getByRole("button", { name: /Familia/ }).last().click();
  await page.waitForTimeout(400);
  await shot("11-familia", true);
  await page.getByRole("button", { name: /Ver becas/ }).click();
  await shot("12-becas", true);
  await page.close();
}
await browser.close();
console.log(errors.length ? errors.join("\n") : "sin errores en consola");
