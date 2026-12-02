/**
 * Compresses an uploaded image File into a lightweight base64 JPEG Data URL
 * suitable for storing directly in Firestore documents and localStorage.
 */
export function compressImageFile(
  file: File,
  maxWidth = 720,
  maxHeight = 540,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Archivo de imagen inválido'));
      img.src = event.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Error leyendo archivo'));
    reader.readAsDataURL(file);
  });
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Subtle, soft pastel illustration for a textile machine when no custom photo is uploaded.
 * Shifts its soft background tint based on maintenance proximity ('ok' | 'soon' | 'urgent').
 */
export function getDefaultMachineImage(
  categoria: string,
  marca: string,
  modelo: string,
  id: string,
  healthTone: 'ok' | 'soon' | 'urgent' | 'repair' = 'ok'
): string {
  let bgStart = '#F0FDF4'; // Very soft mint
  let bgEnd = '#DCFCE7';
  let strokeAccent = '#059669'; // Soft emerald

  if (healthTone === 'soon') {
    bgStart = '#FFFBEB'; // Very soft warm cream/amber
    bgEnd = '#FEF3C7';
    strokeAccent = '#D97706';
  } else if (healthTone === 'urgent') {
    bgStart = '#FFF1F2'; // Very soft rose
    bgEnd = '#FFE4E6';
    strokeAccent = '#E11D48';
  } else if (healthTone === 'repair') {
    bgStart = '#EEF2FF'; // Very soft indigo
    bgEnd = '#E0E7FF';
    strokeAccent = '#4F46E5';
  }

  const safeTitle = escapeXml(`${marca} ${modelo}`.trim());
  const safeCategoria = escapeXml(categoria.trim());

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" width="600" height="320">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgStart}"/>
        <stop offset="100%" stop-color="${bgEnd}"/>
      </linearGradient>
    </defs>
    <rect width="600" height="320" fill="url(#bg)"/>
    <circle cx="480" cy="60" r="110" fill="${strokeAccent}" opacity="0.06"/>
    <circle cx="120" cy="260" r="120" fill="${strokeAccent}" opacity="0.05"/>
    <!-- Table Base -->
    <rect x="130" y="230" width="340" height="8" rx="4" fill="#CBD5E1"/>
    <!-- Machine Bed -->
    <rect x="170" y="206" width="250" height="24" rx="6" fill="#FFFFFF" stroke="${strokeAccent}" stroke-width="2" stroke-opacity="0.65"/>
    <!-- Machine Pillar -->
    <rect x="350" y="106" width="64" height="102" rx="8" fill="#FFFFFF" stroke="${strokeAccent}" stroke-width="2" stroke-opacity="0.65"/>
    <!-- Machine Top Arm -->
    <path d="M 190 106 L 414 106 L 414 148 L 254 148 L 240 172 L 190 172 Z" fill="#FFFFFF" stroke="${strokeAccent}" stroke-width="2" stroke-opacity="0.65" stroke-linejoin="round"/>
    <!-- Handwheel -->
    <circle cx="424" cy="138" r="20" fill="#FFFFFF" stroke="${strokeAccent}" stroke-width="2" stroke-opacity="0.7"/>
    <circle cx="424" cy="138" r="6" fill="${strokeAccent}" opacity="0.5"/>
    <!-- Needle Bar -->
    <line x1="208" y1="172" x2="208" y2="206" stroke="${strokeAccent}" stroke-width="2.5" stroke-opacity="0.8"/>
    <rect x="198" y="198" width="20" height="4" rx="2" fill="${strokeAccent}" opacity="0.75"/>
    <!-- Subtle Caption -->
    <text x="300" y="270" font-family="sans-serif" font-weight="600" font-size="14" fill="#334155" text-anchor="middle">${safeTitle}</text>
    <text x="300" y="290" font-family="sans-serif" font-weight="500" font-size="11.5" fill="${strokeAccent}" opacity="0.85" text-anchor="middle">${safeCategoria}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
