import * as THREE from 'three';

export function createChalkboardTexture(
  teacherName: string,
  subjectName: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep chalkboard slate green
    const grad = ctx.createLinearGradient(0, 0, 1024, 512);
    grad.addColorStop(0, '#1A362C');
    grad.addColorStop(1, '#122720');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle chalk dust smudges
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    for (let i = 0; i < 16; i += 1) {
      ctx.beginPath();
      ctx.arc(80 + i * 58, 120 + ((i * 73) % 280), 48, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chalk border rule
    ctx.strokeStyle = 'rgba(229, 215, 183, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 976, 464);

    // School header
    ctx.fillStyle = '#E8DEC3';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText('COMMANDER PUBLIC SCHOOL', 56, 86);

    ctx.fillStyle = '#C89D45';
    ctx.font = '600 22px sans-serif';
    ctx.fillText('FALL TERM 2026  ·  LIVE CLASSROOM ROSTER', 56, 124);

    ctx.strokeStyle = 'rgba(200, 157, 69, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(56, 144);
    ctx.lineTo(968, 144);
    ctx.stroke();

    // Active lesson details
    ctx.fillStyle = '#F5F2EB';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`Course: ${subjectName}`, 56, 206);

    ctx.fillStyle = '#D6D2C4';
    ctx.font = '24px sans-serif';
    ctx.fillText(`Instructor: ${teacherName}`, 56, 250);

    // Chalkboard academic diagram / notes
    ctx.fillStyle = 'rgba(245, 242, 235, 0.88)';
    ctx.font = '22px monospace';
    ctx.fillText('Today: 01. Concept Review   02. Problem Lab   03. Attendance', 56, 320);
    ctx.fillText('f(x) = ∫ a·x² dx  =  (a/3)x³ + C', 56, 372);

    // Geometric triangle diagram on right
    ctx.strokeStyle = 'rgba(232, 222, 195, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(760, 420);
    ctx.lineTo(930, 420);
    ctx.lineTo(760, 295);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#E8DEC3';
    ctx.font = '18px monospace';
    ctx.fillText('a² + b² = c²', 785, 452);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createFloorTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#E7E0D0';
    ctx.fillRect(0, 0, 512, 512);

    const tile = 128;
    for (let y = 0; y < 512; y += tile) {
      for (let x = 0; x < 512; x += tile) {
        const isAlt = ((x / tile) + (y / tile)) % 2 === 0;
        ctx.fillStyle = isAlt ? '#EDE7D9' : '#E3DCCB';
        ctx.fillRect(x, y, tile, tile);

        ctx.strokeStyle = 'rgba(130, 120, 98, 0.16)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, tile - 2, tile - 2);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createWoodGrainTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#9C6B3F';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 42; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(74, 45, 22, 0.14)' : 'rgba(218, 178, 130, 0.10)';
      ctx.fillRect(0, i * 6, 256, 3);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(17, 37, 30, 0.42)');
    grad.addColorStop(0.55, 'rgba(17, 37, 30, 0.16)');
    grad.addColorStop(1, 'rgba(17, 37, 30, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
