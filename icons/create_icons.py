from PIL import Image, ImageDraw, ImageFont

def create_icon(size, filename):
    # Create image with LinkedIn blue background
    img = Image.new('RGB', (size, size), color='#0a66c2')
    draw = ImageDraw.Draw(img)
    
    # Draw white "LI" text
    try:
        font_size = int(size * 0.5)
        font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', font_size)
    except:
        font = ImageFont.load_default()
    
    text = "LI"
    # Get text bounding box
    bbox = draw.textbbox((0, 0), text, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]
    
    # Center the text
    x = (size - text_width) // 2
    y = (size - text_height) // 2
    
    draw.text((x, y), text, fill='white', font=font)
    
    img.save(filename, 'PNG')
    print(f"Created {filename}")

# Create icons
create_icon(16, 'icon16.png')
create_icon(48, 'icon48.png')
create_icon(128, 'icon128.png')

print("All icons created successfully!")
