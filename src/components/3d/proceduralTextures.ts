"use client";

import * as THREE from "three";
import type { CoachBuildType, CoachCategory } from "@/types/railway";

const textureCache = new Map<string, THREE.CanvasTexture>();

export function getTuftedBerthTexture(): THREE.CanvasTexture {
  const key = "tufted-berth";
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 1600; i++) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      ctx.fillStyle =
        i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.08)";
      ctx.fillRect(x, y, 2, 2);
    }

    ctx.strokeStyle = "rgba(15, 23, 42, 0.25)";
    ctx.lineWidth = 2;
    for (let y = 32; y < 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    for (let x = 64; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  textureCache.set(key, tex);
  return tex;
}

export function getSpeckledFloorTexture(baseColor: string): THREE.CanvasTexture {
  const key = `floor:${baseColor}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 1400; i++) {
      const x = (i * 53) % 256;
      const y = (i * 97) % 256;
      ctx.fillStyle =
        i % 3 === 0 ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.16)";
      ctx.fillRect(x, y, 2, 2);
    }

    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, 256, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 14);
  textureCache.set(key, tex);
  return tex;
}

export function getCorrugatedBodyTexture(
  bodyColor: string,
  stripeColor: string
): THREE.CanvasTexture {
  const key = `body:${bodyColor}:${stripeColor}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = bodyColor;
    ctx.fillRect(0, 0, 256, 256);

    for (let y = 0; y < 256; y += 16) {
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(0, y, 256, 4);
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      ctx.fillRect(0, y + 4, 256, 3);
    }

    ctx.fillStyle = stripeColor;
    ctx.fillRect(0, 112, 256, 24);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(6, 1);
  textureCache.set(key, tex);
  return tex;
}

export interface CoachLiverySpec {
  category: CoachCategory;
  rakeType: CoachBuildType;
  themeId: string;
  coachId: string;
  trainNumber?: string;
  trainName?: string;
}

/**
 * Generates an authentic full-side elevation texture for Indian Railways coaches:
 * - LHB AC (1A/2A/3A/3E/CC/EC): Fiery Crimson Red upper + Silver-Grey skirt + diagonal end flares + Indian flag + crest
 * - Utkrisht / LHB Sleeper (SL): Mustard Yellow + Maroon belt + diagonal maroon end flares + "SLEEPER" stencil
 * - ICF Classic Blue Sleeper (SL): Deep Navy Blue + Ice-Blue window band + white "SLEEPER CLASS" stencil
 * - General / Second Class (GEN/2S): Royal Blue + Ice-Blue window band + Yellow/Black diagonal hazard stripes
 */
export function getCoachLiveryTexture(spec: CoachLiverySpec): THREE.CanvasTexture {
  const key = `livery:${spec.themeId}:${spec.category}:${spec.rakeType}:${spec.coachId}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const W = 1024;
  const H = 256;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const isVandeBharat = spec.themeId === "VANDE_BHARAT";
    const isTejas = spec.themeId === "TEJAS_LHB";
    const isHumsafar = spec.themeId === "HUMSAFAR_LHB";
    const isGaribRath = spec.themeId === "GARIB_RATH";
    const isIcf = spec.rakeType === "ICF";
    const isGen = spec.category === "GEN" || spec.category === "2S";
    const isSleeper = spec.category === "SL";
    const isBrake = spec.category === "BRAKE";
    const isPantry = spec.category === "PANTRY";

    if (isVandeBharat) {
      // Pearl White body + Sapphire Blue window band + Saffron bottom stripe
      ctx.fillStyle = "#F1F5F9";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(0, 56, W, 84);
      ctx.fillStyle = "#1D4ED8";
      ctx.fillRect(0, 146, W, 38);
      ctx.fillStyle = "#EA580C";
      ctx.fillRect(0, 188, W, 10);
    } else if (isGen) {
      // Reference Image 5: Classic Royal Blue + Ice-Blue Window Band + Yellow/Black Hazard Stripes
      ctx.fillStyle = "#1D428A";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#BAE6FD";
      ctx.fillRect(0, 62, W, 86);

      // Diagonal Yellow & Black General Class Hazard Stripes near both boarding doors
      const drawHazardBlock = (startX: number, width: number) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(startX, 18, width, 42);
        ctx.clip();
        ctx.fillStyle = "#FACC15";
        ctx.fillRect(startX, 18, width, 42);
        ctx.fillStyle = "#0F172A";
        for (let sx = startX - 40; sx < startX + width + 40; sx += 22) {
          ctx.beginPath();
          ctx.moveTo(sx, 60);
          ctx.lineTo(sx + 11, 60);
          ctx.lineTo(sx + 34, 18);
          ctx.lineTo(sx + 23, 18);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      };
      drawHazardBlock(28, 120);
      drawHazardBlock(W - 148, 120);

      // Gold "SECOND CLASS" stencil
      ctx.fillStyle = "#FACC15";
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("द्वितीय श्रेणी   SECOND CLASS", W / 2, 46);
    } else if (isSleeper && !isIcf && !isGaribRath) {
      // Reference Image 2: Utkrisht Mustard Yellow + Maroon Belt + Angled Maroon End Flares
      ctx.fillStyle = "#DAA520";
      ctx.fillRect(0, 0, W, H);

      // Maroon waist belt
      ctx.fillStyle = "#7F1D1D";
      ctx.fillRect(0, 166, W, 24);

      // Maroon angled end flares
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(0, 148);
      ctx.lineTo(130, H);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(W, H);
      ctx.lineTo(W, 148);
      ctx.lineTo(W - 130, H);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#1E293B";
      ctx.font = "bold 22px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("शयनयान   SLEEPER", W / 2, 44);
    } else if (isSleeper && isIcf) {
      // Reference Image 3: ICF Classic Deep Navy Blue + Ice-Blue Window Band + White Stencil
      ctx.fillStyle = "#1E3A8A";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#CBE3F5";
      ctx.fillRect(0, 62, W, 86);

      ctx.fillStyle = "#F8FAFC";
      ctx.font = "bold 22px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("शयनयान   SLEEPER CLASS", W / 2, 44);
    } else {
      // Reference Images 1 & 4: LHB Crimson Red + Metallic Silver-Grey Skirt + Diagonal End Flares
      const upperColor = isTejas
        ? "#EA580C"
        : isHumsafar
        ? "#1D4ED8"
        : isGaribRath
        ? "#047857"
        : isBrake
        ? "#475569"
        : isPantry
        ? "#9A3412"
        : "#C8102E";

      const lowerColor = isTejas ? "#FACC15" : "#B4BEC8";

      ctx.fillStyle = upperColor;
      ctx.fillRect(0, 0, W, 160);

      ctx.fillStyle = lowerColor;
      ctx.fillRect(0, 160, W, H - 160);

      // Signature LHB diagonal silver-grey flare at both ends
      ctx.fillStyle = lowerColor;
      ctx.beginPath();
      ctx.moveTo(0, 160);
      ctx.lineTo(0, 48);
      ctx.lineTo(118, 160);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(W, 160);
      ctx.lineTo(W, 48);
      ctx.lineTo(W - 118, 160);
      ctx.closePath();
      ctx.fill();

      // Thin white pinstripe along red-silver boundary
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillRect(0, 158, W, 3);

      // Class wording stencil above windows
      const classLabel =
        spec.category === "1A"
          ? "प्रथम वातानुकूलित   AC FIRST CLASS"
          : spec.category === "2A"
          ? "वातानुकूलित 2 टियर   AC 2 TIER"
          : spec.category === "3E"
          ? "वातानुकूलित 3 इकोनॉमी   AC 3 ECONOMY"
          : spec.category === "PANTRY"
          ? "पैंट्री कार   PANTRY CAR"
          : spec.category === "BRAKE"
          ? "जनरेटर एवं ब्रेक यान   EOG / SLRD"
          : "वातानुकूलित 3 टियर   AC THREE TIER";

      ctx.fillStyle = "rgba(255,255,255,0.86)";
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(classLabel, W / 2, 34);
    }

    // Subtle horizontal LHB/ICF stainless panel corrugations across entire side
    for (let y = 0; y < H; y += 14) {
      ctx.fillStyle = "rgba(255,255,255,0.04)";
      ctx.fillRect(0, y, W, 2);
      ctx.fillStyle = "rgba(0,0,0,0.08)";
      ctx.fillRect(0, y + 2, W, 2);
    }

    // Indian Tricolor Flag Decal near right door (Image 1)
    if (!isVandeBharat) {
      const fx = W - 168;
      const fy = 40;
      ctx.fillStyle = "#FF9933";
      ctx.fillRect(fx, fy, 26, 5);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(fx, fy + 5, 26, 5);
      ctx.fillStyle = "#138808";
      ctx.fillRect(fx, fy + 10, 26, 5);
    }

    // Indian Railways Red/White Circular Emblem on Lower Skirt (Image 1 & 4)
    ctx.beginPath();
    ctx.arc(W / 2, 206, 16, 0, Math.PI * 2);
    ctx.fillStyle = "#DC2626";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#F8FAFC";
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  textureCache.set(key, tex);
  return tex;
}
