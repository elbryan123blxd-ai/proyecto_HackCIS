import type { Scored } from "@rumbo/engine";

function rr(x: CanvasRenderingContext2D, l: number, t: number, w: number, h: number, r: number) {
  x.beginPath();
  x.moveTo(l + r, t);
  x.arcTo(l + w, t, l + w, t + h, r);
  x.arcTo(l + w, t + h, l, t + h, r);
  x.arcTo(l, t + h, l, t, r);
  x.arcTo(l, t, l + w, t, r);
  x.closePath();
}

function fit(x: CanvasRenderingContext2D, t: string, w: number) {
  while (x.measureText(t).width > w && t.length > 4) t = t.slice(0, -2);
  return t;
}

export async function shareCard(top: Scored[], nick: string) {
  await document.fonts.ready;
  const cv = document.createElement("canvas");
  cv.width = 1080;
  cv.height = 1350;
  const x = cv.getContext("2d")!;
  x.fillStyle = "#F4F5FA";
  x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = "#181B45";
  x.font = "800 84px 'Bricolage Grotesque Variable', sans-serif";
  x.fillText("Mis 3 rumbos", 70, 160);
  x.fillStyle = "#4A4F7A";
  x.font = "500 40px 'Figtree Variable', sans-serif";
  x.fillText(fit(x, nick || "Mi perfil", 900), 70, 225);
  top.forEach((r, i) => {
    const y = 300 + i * 290;
    x.fillStyle = "#181B45";
    rr(x, 76, y + 6, 940, 250, 34);
    x.fill();
    x.fillStyle = i === 0 ? "#FFC533" : "#FFFFFF";
    rr(x, 70, y, 940, 250, 34);
    x.fill();
    x.strokeStyle = "#181B45";
    x.lineWidth = 4;
    x.stroke();
    x.fillStyle = "#D1226B";
    x.font = "800 72px 'Bricolage Grotesque Variable', sans-serif";
    x.fillText(String(i + 1), 110, y + 110);
    x.fillStyle = "#181B45";
    x.font = "800 52px 'Bricolage Grotesque Variable', sans-serif";
    x.fillText(fit(x, r.c.nombre, 800), 190, y + 105);
    x.font = "500 36px 'Figtree Variable', sans-serif";
    x.fillStyle = "#4A4F7A";
    x.fillText(`${r.c.tipo === "U" ? "Universitaria" : "Técnica"} · ${r.c.dur} años`, 190, y + 165);
    x.fillStyle = "#0E9AA7";
    x.fillText(`Afinidad ${r.s} de 100`, 190, y + 215);
  });
  x.fillStyle = "#4A4F7A";
  x.font = "500 32px 'Figtree Variable', sans-serif";
  x.fillText("Rumbo orienta, no decide. La decisión es mía y de mi familia.", 70, 1280);

  const blob: Blob | null = await new Promise((res) => cv.toBlob(res, "image/png"));
  if (!blob) return;
  const file = new File([blob], "mi-rumbo.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Mis 3 rumbos" });
      return;
    } catch {
      /* el usuario canceló: se descarga como respaldo */
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "mi-rumbo.png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
