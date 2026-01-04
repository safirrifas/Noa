#!/usr/bin/env python3
"""
Genera splash screens para iOS y Android
"""

import os
from PIL import Image, ImageDraw, ImageFont

# Directorio de salida
OUTPUT_DIR = "client/public/splash"
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Colores del tema
BG_COLOR = "#0f172a"  # slate-900
ACCENT_COLOR = "#3b82f6"  # blue-500

# Resoluciones de splash screens para iOS
IOS_SIZES = [
    (2048, 2732, "ipad-pro-12.9"),
    (1668, 2388, "ipad-pro-11"),
    (1536, 2048, "ipad-pro-10.5"),
    (1668, 2224, "ipad-10.2"),
    (1242, 2688, "iphone-xs-max"),
    (1125, 2436, "iphone-x"),
    (828, 1792, "iphone-xr"),
    (1242, 2208, "iphone-8-plus"),
    (750, 1334, "iphone-8"),
]

# Resoluciones para Android
ANDROID_SIZES = [
    (1080, 1920, "android-xxhdpi"),
    (720, 1280, "android-xhdpi"),
    (480, 800, "android-hdpi"),
]

def create_splash(width, height, name):
    """Crea una splash screen con el logo centrado"""
    # Crear imagen con fondo
    img = Image.new('RGB', (width, height), BG_COLOR)
    draw = ImageDraw.Draw(img)
    
    # Tamaño del logo (30% del ancho)
    logo_size = int(width * 0.3)
    
    # Posición centrada
    x = (width - logo_size) // 2
    y = (height - logo_size) // 2
    
    # Dibujar círculo con gradiente simulado
    for i in range(5):
        offset = i * 10
        color_intensity = 255 - (i * 30)
        color = f"#{color_intensity:02x}{color_intensity//2:02x}{255:02x}"
        draw.ellipse(
            [x + offset, y + offset, x + logo_size - offset, y + logo_size - offset],
            fill=color,
            outline=None
        )
    
    # Dibujar letra "N" en el centro
    try:
        # Intentar usar una fuente del sistema
        font_size = logo_size // 2
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", font_size)
    except:
        # Fallback a fuente por defecto
        font = ImageFont.load_default()
    
    text = "N"
    # Obtener bbox del texto
    bbox = draw.textbbox((0, 0), text, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]
    
    text_x = x + (logo_size - text_width) // 2
    text_y = y + (logo_size - text_height) // 2
    
    draw.text((text_x, text_y), text, fill="white", font=font)
    
    # Agregar nombre de la app debajo
    app_name = "Noa"
    try:
        app_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", width // 20)
    except:
        app_font = ImageFont.load_default()
    
    bbox = draw.textbbox((0, 0), app_name, font=app_font)
    app_text_width = bbox[2] - bbox[0]
    app_x = (width - app_text_width) // 2
    app_y = y + logo_size + 50
    
    draw.text((app_x, app_y), app_name, fill="white", font=app_font)
    
    # Guardar
    output_path = os.path.join(OUTPUT_DIR, f"splash-{name}.png")
    img.save(output_path, "PNG", optimize=True)
    print(f"✓ Generado: {output_path}")

def main():
    print("Generando splash screens...")
    print("=" * 50)
    
    # Generar splash screens para iOS
    print("\n📱 iOS Splash Screens:")
    for width, height, name in IOS_SIZES:
        create_splash(width, height, name)
        # También generar versión landscape
        create_splash(height, width, f"{name}-landscape")
    
    # Generar splash screens para Android
    print("\n🤖 Android Splash Screens:")
    for width, height, name in ANDROID_SIZES:
        create_splash(width, height, name)
        create_splash(height, width, f"{name}-landscape")
    
    print("\n" + "=" * 50)
    print("✅ Splash screens generados exitosamente!")
    print(f"📁 Ubicación: {OUTPUT_DIR}/")

if __name__ == "__main__":
    main()
