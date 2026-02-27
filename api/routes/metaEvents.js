// Meta Pixel Event Tracker Helper
const MetaPixel = {
  
  // Track product view
  trackViewContent: (productId, productPrice, productName = '') => {
    if (typeof fbq !== 'undefined') {
      fbq('track', 'ViewContent', {
        content_ids: [productId],
        content_type: 'product',
        content_name: productName,
        value: productPrice,
        currency: 'INR'
      });
      console.log('✓ ViewContent tracked:', productId);
    }
  },

  // Track add to cart
  trackAddToCart: (productId, productPrice, productName = '') => {
    if (typeof fbq !== 'undefined') {
      fbq('track', 'AddToCart', {
        content_ids: [productId],
        content_type: 'product',
        content_name: productName,
        value: productPrice,
        currency: 'INR'
      });
      console.log('✓ AddToCart tracked:', productId);
    }
  },

  // Track checkout initiation
  trackInitiateCheckout: (cartValue, itemCount) => {
    if (typeof fbq !== 'undefined') {
      fbq('track', 'InitiateCheckout', {
        value: cartValue,
        currency: 'INR',
        num_items: itemCount
      });
      console.log('✓ InitiateCheckout tracked');
    }
  },

  // Track purchase
  trackPurchase: (totalAmount, productIds) => {
    if (typeof fbq !== 'undefined') {
      fbq('track', 'Purchase', {
        value: totalAmount,
        currency: 'INR',
        content_ids: productIds,
        content_type: 'product'
      });
      console.log('✓ Purchase tracked');
    }
  },

  // Track view cart
  trackViewCart: (cartValue, productIds) => {
    if (typeof fbq !== 'undefined') {
      fbq('track', 'ViewCart', {
        value: cartValue,
        currency: 'INR',
        content_ids: productIds,
        content_type: 'product'
      });
      console.log('✓ ViewCart tracked');
    }
  }
};// Meta Pixel Event Tracker Helper
const MetaPixel = {
  
  // Track product view
  trackViewContent: (productId, productPrice, productName = '') => {
    if (typeof fbq !== 'undefined') {
      fbq('track', 'ViewContent', {
        content_ids: [productId],
        content_type: 'product',
        content_name: productName,
        value: productPrice,
        currency: 'INR'
      });
      console.log('✓ ViewContent tracked:', productId);
    }
  },

  // Track add to cart
  trackAddToCart: (productId, productPrice, productName = '') => {
    if (typeof fbq !== 'undefined') {
      fbq('track', 'AddToCart', {
        content_ids: [productId],
        content_type: 'product',
        content_name: productName,
        value: productPrice,
        currency: 'INR'
      });
      console.log('✓ AddToCart tracked:', productId);
    }
  },

  // Track checkout initiation
  trackInitiateCheckout: (cartValue, itemCount) => {
    if (typeof fbq !== 'undefined') {
      fbq('track', 'InitiateCheckout', {
        value: cartValue,
        currency: 'INR',
        num_items: itemCount
      });
      console.log('✓ InitiateCheckout tracked');
    }
  },

  // Track purchase
  trackPurchase: (totalAmount, productIds) => {
    if (typeof fbq !== 'undefined') {
      fbq('track', 'Purchase', {
        value: totalAmount,
        currency: 'INR',
        content_ids: productIds,
        content_type: 'product'
      });
      console.log('✓ Purchase tracked');
    }
  },

  // Track view cart
  trackViewCart: (cartValue, productIds) => {
    if (typeof fbq !== 'undefined') {
      fbq('track', 'ViewCart', {
        value: cartValue,
        currency: 'INR',
        content_ids: productIds,
        content_type: 'product'
      });
      console.log('✓ ViewCart tracked');
    }
  }
};// Meta Pixel Event Tracker Helper
const MetaPixel = {
  
  // Track product view
  trackViewContent: (productId, productPrice, productName = '') => {
    if (typeof fbq !== 'undefined') {
      fbq('track', 'ViewContent', {
        content_ids: [productId],
        content_type: 'product',
        content_name: productName,
        value: productPrice,
        currency: 'INR'
      });
      console.log('✓ ViewContent tracked:', productId);
    }
  },

  // Track add to cart
  trackAddToCart: (productId, productPrice, productName = '') => {
    if (typeof fbq !== 'undefined') {
      fbq('track', 'AddToCart', {
        content_ids: [productId],
        content_type: 'product',
        content_name: productName,
        value: productPrice,
        currency: 'INR'
      });
      console.log('✓ AddToCart tracked:', productId);
    }
  },

  // Track checkout initiation
  trackInitiateCheckout: (cartValue, itemCount) => {
    if (typeof fbq !== 'undefined') {
      fbq('track', 'InitiateCheckout', {
        value: cartValue,
        currency: 'INR',
        num_items: itemCount
      });
      console.log('✓ InitiateCheckout tracked');
    }
  },

  // Track purchase
  trackPurchase: (totalAmount, productIds) => {
    if (typeof fbq !== 'undefined') {
      fbq('track', 'Purchase', {
        value: totalAmount,
        currency: 'INR',
        content_ids: productIds,
        content_type: 'product'
      });
      console.log('✓ Purchase tracked');
    }
  },

  // Track view cart
  trackViewCart: (cartValue, productIds) => {
    if (typeof fbq !== 'undefined') {
      fbq('track', 'ViewCart', {
        value: cartValue,
        currency: 'INR',
        content_ids: productIds,
        content_type: 'product'
      });
      console.log('✓ ViewCart tracked');
    }
  }
};
