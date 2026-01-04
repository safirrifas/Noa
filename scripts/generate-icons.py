#!/usr/bin/env python3
"""
Script para generar iconos PWA para Noa
"""

import os
from pathlib import Path

# Directorio de salida
OUTPUT_DIR = Path("/home/ubuntu/noa/client/public/icons")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# Colores de Noa
PRIMARY_COLOR = "#14b8a6"  # Teal
BG_COLOR = "#0a0a0a"  # Dark background
LIGHT_COLOR = "#ffffff"

def create_svg_icon(size: int, maskable: bool = False) -> str:
    """Genera un icono SVG con el logo de Noa"""
    padding = size * 0.1 if maskable else 0
    inner_size = size - (padding * 2)
    
    # Centro y radio para el círculo
    cx = size / 2
    cy = size / 2
    
    if maskable:
        # Para maskable, el contenido debe estar en el "safe zone" (80% central)
        safe_radius = size * 0.4
        spark_size = safe_radius * 0.6
    else:
        safe_radius = size * 0.45
        spark_size = safe_radius * 0.65
    
    # Crear el SVG con el logo de Noa (sparkles/estrella)
    svg = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg width="{size}" height="{size}" viewBox="0 0 {size} {size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:{PRIMARY_COLOR};stop-opacity:1" />
      <stop offset="100%" style="stop-color:#0d9488;stop-opacity:1" />
    </linearGradient>
  </defs>
  
  <!-- Background -->
  <rect width="{size}" height="{size}" fill="{BG_COLOR}" rx="{size * 0.15 if not maskable else 0}"/>
  
  <!-- Círculo de fondo con gradiente -->
  <circle cx="{cx}" cy="{cy}" r="{safe_radius}" fill="url(#grad1)" opacity="0.15"/>
  
  <!-- Estrella/Sparkle principal (logo de Noa) -->
  <g transform="translate({cx}, {cy})">
    <!-- Rayos de la estrella -->
    <path d="M 0 -{spark_size} 
             L {spark_size * 0.15} -{spark_size * 0.15} 
             L {spark_size} 0 
             L {spark_size * 0.15} {spark_size * 0.15} 
             L 0 {spark_size} 
             L -{spark_size * 0.15} {spark_size * 0.15} 
             L -{spark_size} 0 
             L -{spark_size * 0.15} -{spark_size * 0.15} 
             Z" 
          fill="url(#grad1)"/>
    
    <!-- Punto central brillante -->
    <circle cx="0" cy="0" r="{spark_size * 0.12}" fill="{LIGHT_COLOR}"/>
    
    <!-- Pequeñas estrellas decorativas -->
    <circle cx="{spark_size * 0.6}" cy="-{spark_size * 0.6}" r="{spark_size * 0.08}" fill="{PRIMARY_COLOR}" opacity="0.7"/>
    <circle cx="-{spark_size * 0.5}" cy="{spark_size * 0.7}" r="{spark_size * 0.06}" fill="{PRIMARY_COLOR}" opacity="0.5"/>
  </g>
  
  <!-- Letra N estilizada -->
  <text x="{cx}" y="{cy + spark_size * 1.1}" 
        font-family="system-ui, -apple-system, sans-serif" 
        font-size="{spark_size * 0.4}" 
        font-weight="bold" 
        fill="{LIGHT_COLOR}" 
        text-anchor="middle" 
        opacity="0.9">NOA</text>
</svg>'''
    
    return svg


def create_shortcut_icon(name: str, icon_char: str) -> str:
    """Genera un icono de shortcut"""
    size = 96
    svg = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg width="{size}" height="{size}" viewBox="0 0 {size} {size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="{size}" height="{size}" fill="{BG_COLOR}" rx="16"/>
  <circle cx="48" cy="48" r="36" fill="{PRIMARY_COLOR}" opacity="0.2"/>
  <text x="48" y="56" font-family="system-ui" font-size="32" fill="{PRIMARY_COLOR}" text-anchor="middle">{icon_char}</text>
</svg>'''
    return svg


def svg_to_png(svg_content: str, output_path: Path, size: int):
    """Convierte SVG a PNG usando cairosvg si está disponible, sino guarda SVG"""
    try:
        import cairosvg
        cairosvg.svg2png(bytestring=svg_content.encode(), write_to=str(output_path), 
                        output_width=size, output_height=size)
        print(f"✓ Generado PNG: {output_path}")
    except ImportError:
        # Si no hay cairosvg, usar Pillow con svglib
        try:
            from svglib.svglib import svg2rlg
            from reportlab.graphics import renderPM
            from io import BytesIO
            
            svg_io = BytesIO(svg_content.encode())
            drawing = svg2rlg(svg_io)
            if drawing:
                scale = size / max(drawing.width, drawing.height)
                drawing.width = size
                drawing.height = size
                drawing.scale(scale, scale)
                renderPM.drawToFile(drawing, str(output_path), fmt="PNG")
                print(f"✓ Generado PNG (svglib): {output_path}")
            else:
                raise Exception("No se pudo procesar SVG")
        except Exception as e:
            # Fallback: guardar como SVG y crear PNG simple con Pillow
            svg_path = output_path.with_suffix('.svg')
            with open(svg_path, 'w') as f:
                f.write(svg_content)
            
            # Crear PNG simple con Pillow
            from PIL import Image, ImageDraw
            
            img = Image.new('RGBA', (size, size), (10, 10, 10, 255))
            draw = ImageDraw.Draw(img)
            
            # Dibujar círculo de fondo
            padding = size * 0.1
            draw.ellipse([padding, padding, size-padding, size-padding], 
                        fill=(20, 184, 166, 40))
            
            # Dibujar estrella simplificada
            cx, cy = size // 2, size // 2
            star_size = int(size * 0.3)
            
            # Estrella de 4 puntas
            points = [
                (cx, cy - star_size),  # Top
                (cx + star_size // 4, cy - star_size // 4),
                (cx + star_size, cy),  # Right
                (cx + star_size // 4, cy + star_size // 4),
                (cx, cy + star_size),  # Bottom
                (cx - star_size // 4, cy + star_size // 4),
                (cx - star_size, cy),  # Left
                (cx - star_size // 4, cy - star_size // 4),
            ]
            draw.polygon(points, fill=(20, 184, 166, 255))
            
            # Punto central
            dot_size = star_size // 5
            draw.ellipse([cx - dot_size, cy - dot_size, cx + dot_size, cy + dot_size], 
                        fill=(255, 255, 255, 255))
            
            img.save(output_path, 'PNG')
            print(f"✓ Generado PNG (Pillow): {output_path}")


def main():
    # Tamaños de iconos estándar para PWA
    sizes = [72, 96, 128, 144, 152, 192, 384, 512]
    
    print("🎨 Generando iconos PWA para Noa...")
    print("-" * 40)
    
    # Generar iconos normales
    for size in sizes:
        svg = create_svg_icon(size, maskable=False)
        output_path = OUTPUT_DIR / f"icon-{size}x{size}.png"
        svg_to_png(svg, output_path, size)
    
    # Generar iconos maskable (para Android)
    for size in [192, 512]:
        svg = create_svg_icon(size, maskable=True)
        output_path = OUTPUT_DIR / f"icon-maskable-{size}x{size}.png"
        svg_to_png(svg, output_path, size)
    
    # Generar iconos de shortcuts
    shortcuts = [
        ("shortcut-project", "📁"),
        ("shortcut-seo", "📊"),
        ("shortcut-diagnostic", "🔍"),
    ]
    
    for name, icon_char in shortcuts:
        svg = create_shortcut_icon(name, icon_char)
        output_path = OUTPUT_DIR / f"{name}.png"
        svg_to_png(svg, output_path, 96)
    
    # Generar favicon
    svg = create_svg_icon(32, maskable=False)
    svg_to_png(svg, OUTPUT_DIR.parent / "favicon.png", 32)
    
    # Generar apple-touch-icon
    svg = create_svg_icon(180, maskable=False)
    svg_to_png(svg, OUTPUT_DIR.parent / "apple-touch-icon.png", 180)
    
    print("-" * 40)
    print("✅ Iconos generados exitosamente!")


if __name__ == "__main__":
    main()
