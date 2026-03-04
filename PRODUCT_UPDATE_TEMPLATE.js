// PRODUCT UPDATE TEMPLATE
// Copy this structure and update cart.js with your actual Instagram products
// Visit https://www.instagram.com/wear_mair/ to get product details

// Example structure for each product:
const productTemplate = {
    'product-id': {
        id: 'product-id',                    // Unique ID (e.g., 'product-1', 'product-2')
        name: 'Product Name from Instagram',  // Exact name from Instagram post
        description: 'Full description from Instagram caption', // Copy from Instagram
        price: '299',                         // Price as number string (no $ sign)
        image: 'filename.jpg',                 // Image filename you downloaded
        category: 'clothing'                   // 'clothing', 'lighter-cases', or 'custom'
    }
};

// STEP-BY-STEP GUIDE:
// 1. Visit https://www.instagram.com/wear_mair/
// 2. For each product post:
//    - Download the main product image
//    - Copy the product name from the caption
//    - Copy the description/details from the caption
//    - Note the price (if mentioned)
//    - Save image with a clear filename (e.g., 'calligraphy-tee-black.jpg')
// 3. Add each product to the products object in cart.js
// 4. Update shop.html to match the new product IDs and images
// 5. Update product names, descriptions, and prices in shop.html

// EXAMPLE - Replace with your actual products:
const exampleProducts = {
    'product-1': {
        id: 'product-1',
        name: 'Arabic Calligraphy Tee',
        description: 'Hand-painted white t-shirt featuring intricate Arabic calligraphy. One-of-one design.',
        price: '299',
        image: 'arabic-calligraphy-tee.jpg',
        category: 'clothing'
    },
    'product-2': {
        id: 'product-2',
        name: 'Anatomical Heart Design',
        description: 'Detailed anatomical heart illustration hand-painted on premium white tee.',
        price: '299',
        image: 'anatomical-heart-tee.jpg',
        category: 'clothing'
    },
    // Add more products following this structure...
};

