# How to Update Products from Instagram

## Instagram Link
**https://www.instagram.com/wear_mair/**

## Step-by-Step Guide

### 1. Visit Instagram and Collect Product Information
1. Go to https://www.instagram.com/wear_mair/
2. Browse through the posts
3. For each product you want to add:
   - **Download the main product image** (right-click → Save Image)
   - **Copy the product name** from the caption
   - **Copy the description/details** from the caption
   - **Note the price** (if mentioned in the post)

### 2. Save Images
- Save all downloaded images to the same folder as your HTML files
- Use clear, descriptive filenames (e.g., `arabic-calligraphy-tee.jpg`, `dragon-lighter-case.jpg`)

### 3. Update `cart.js`
Open `cart.js` and update the `products` object with your Instagram product data:

```javascript
const products = {
    'product-1': {
        id: 'product-1',
        name: 'Product Name from Instagram',  // ← Update this
        description: 'Description from Instagram caption', // ← Update this
        price: '299',  // ← Update with actual price (no $ sign)
        image: 'your-image-filename.jpg',  // ← Update with your image filename
        category: 'clothing'  // or 'lighter-cases' or 'custom'
    },
    // Add more products...
};
```

### 4. Update `shop.html`
For each product in `shop.html`, update:
- Product name (`<h3>` tag)
- Description (`<p>` tag)
- Price (`<p>` tag)
- Image source (`<img src="">`)
- Product link (`href="product.html?id=product-X"`)

### 5. Match Product IDs
Make sure the product IDs in `cart.js` match the IDs used in `shop.html` links.

## Example Update

**From Instagram:**
- Image: Downloaded as `calligraphy-tee.jpg`
- Name: "Arabic Calligraphy White Tee"
- Description: "Hand-painted one-of-one design featuring intricate Arabic calligraphy"
- Price: $299

**In cart.js:**
```javascript
'product-1': {
    id: 'product-1',
    name: 'Arabic Calligraphy White Tee',
    description: 'Hand-painted one-of-one design featuring intricate Arabic calligraphy',
    price: '299',
    image: 'calligraphy-tee.jpg',
    category: 'clothing'
}
```

**In shop.html:**
```html
<h3 class="heading-serif text-xl font-bold mb-2">Arabic Calligraphy White Tee</h3>
<p class="text-gray-400 text-sm mb-3">Hand-painted one-of-one design featuring intricate Arabic calligraphy</p>
<p class="text-metallic text-lg font-medium mb-3">$299</p>
<img src="calligraphy-tee.jpg" alt="Arabic Calligraphy White Tee">
```

## Notes
- Keep product IDs consistent across all files
- Image filenames must match exactly (case-sensitive)
- Prices should be numbers only (no $ sign in cart.js)
- Categories: 'clothing', 'lighter-cases', or 'custom'

