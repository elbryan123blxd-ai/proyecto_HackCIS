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

function wrap(x: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && x.measureText(next).width > width) { lines.push(line); line = word; }
    else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export async function shareCard(top: Scored[], nick: string) {
  await document.fonts.ready;
  const cv = document.createElement("canvas");
  cv.width = 1080;
  cv.height = 1350;
  const x = cv.getContext("2d")!;
  x.fillStyle = "#F5F7FA";
  x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = "#E8F4F2";
  rr(x, 48, 40, 984, 230, 36);
  x.fill();
  x.fillStyle = "#D1226B";
  x.font = "800 34px 'Bricolage Grotesque Variable', sans-serif";
  x.fillText("rumbo.", 84, 98);
  x.fillStyle = "#17646A";
  x.font = "600 22px 'Figtree Variable', sans-serif";
  x.fillText("Orienta, no decide", 224, 96);
  x.fillStyle = "#181B45";
  x.font = "800 68px 'Bricolage Grotesque Variable', sans-serif";
  x.fillText("Mis 3 rumbos", 84, 182);
  x.fillStyle = "#53627B";
  x.font = "500 26px 'Figtree Variable', sans-serif";
  x.fillText(nick && !/^Perfil\s/i.test(nick) ? `Opciones que quiero explorar · ${nick}` : "Opciones para seguir explorando", 84, 230);
  top.forEach((r, i) => {
    const y = 306 + i * 270;
    x.fillStyle = i === 0 ? "#F6FBFA" : "#FFFFFF";
    rr(x, 64, y, 952, 246, 30);
    x.fill();
    x.strokeStyle = i === 0 ? "#8AC5BC" : "#DDE4ED";
    x.lineWidth = 2;
    x.stroke();
    x.fillStyle = "#FFF1C2";
    rr(x, 92, y + 28, 58, 58, 20);
    x.fill();
    x.fillStyle = "#725813";
    x.font = "800 30px 'Bricolage Grotesque Variable', sans-serif";
    x.fillText(String(i + 1), 112, y + 68);
    x.fillStyle = "#17646A";
    x.font = "600 22px 'Figtree Variable', sans-serif";
    x.fillText(r.c.area, 178, y + 49);
    x.fillStyle = "#181B45";
    let size = 44;
    x.font = `800 ${size}px 'Bricolage Grotesque Variable', sans-serif`;
    while (wrap(x, r.c.nombre, 784).length > 2 && size > 28) {
      size -= 2;
      x.font = `800 ${size}px 'Bricolage Grotesque Variable', sans-serif`;
    }
    wrap(x, r.c.nombre, 784).forEach((line, j) => x.fillText(line, 178, y + 105 + j * 49));
    x.font = "600 24px 'Figtree Variable', sans-serif";
    const meta = `${r.c.tipo === "U" ? "Universidad" : "Instituto"}  ·  ${r.c.dur} años`;
    x.fillStyle = "#EDF2F6";
    rr(x, 178, y + 178, x.measureText(meta).width + 34, 42, 14);
    x.fill();
    x.fillStyle = "#53627B";
    x.fillText(meta, 195, y + 207);
  });
  x.fillStyle = "#181B45";
  x.font = "700 30px 'Bricolage Grotesque Variable', sans-serif";
  x.fillText("No necesito decidir hoy.", 84, 1198);
  x.fillStyle = "#53627B";
  x.font = "500 25px 'Figtree Variable', sans-serif";
  x.fillText("Explorar y conversar también es avanzar.", 84, 1240);
  x.font = "500 20px 'Figtree Variable', sans-serif";
  x.fillText("Una orientación para conocer opciones, no una decisión definitiva.", 84, 1292);

  const blob: Blob | null = await new Promise((res) => cv.toBlob(res, "image/png"));
  if (!blob) throw new Error("No se pudo crear la imagen");
  const file = new File([blob], "mi-rumbo.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Mis 3 rumbos" });
      return true;
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return false;
      /* Si compartir no está disponible, se descarga la imagen. */
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "mi-rumbo.png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return true;
}
