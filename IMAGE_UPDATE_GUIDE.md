# Image Update Guide for Mair Website

## Instagram Link
All Instagram links have been updated to: **https://www.instagram.com/wear_mair/**

## How to Update Product Images from Instagram

### Step 1: Download Images from Instagram
1. Visit https://www.instagram.com/wear_mair/
2. Browse through the posts to find product images
3. Download the images you want to use for each product
4. Save them in the same folder as your HTML files

### Step 2: Update Product Images
The product images are referenced in `cart.js` in the `products` object. Each product has an `image` property.

**Current product structure:**
- Product 1: `WhatsApp Image 2025-12-03 at 08.45.49.jpeg`
- Product 2: `WhatsApp Image 2025-12-03 at 08.45.50.jpeg`
- Product 3: `WhatsApp Image 2025-12-03 at 08.45.52.jpeg`
- Product 4: `WhatsApp Image 2025-12-03 at 08.45.54.jpeg`
- Product 5: `WhatsApp Image 2025-12-03 at 08.45.55.jpeg`
- Product 6: `WhatsApp Image 2025-12-03 at 08.45.53.jpeg`
- Product 7: `WhatsApp Image 2025-12-03 at 08.45.53 (1).jpeg`
- Product 8: `WhatsApp Image 2025-12-03 at 08.45.54 (1).jpeg`
- Product 9: `WhatsApp Image 2025-12-04 at 10.24.01.jpeg`

### Step 3: Replace Images
1. Rename your downloaded Instagram images to match the filenames above, OR
2. Update the `image` property in `cart.js` to match your new image filenames

### Step 4: Update Product Information (Optional)
You can also update product names, descriptions, and prices in `cart.js` to match your actual Instagram products.

## Files to Update
- `cart.js` - Product data and image references
- `shop.html` - Product grid images
- `index.html` - Hero and featured section images

## Note
The "Add to Cart" button is already working on:
- ✅ Shop page (each product)
- ✅ Product detail page (when you click a product)

All Instagram links are now pointing to: **https://www.instagram.com/wear_mair/**

