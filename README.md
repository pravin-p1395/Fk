# Flipkart Clone - Full Stack

## Setup
1. Install Node.js
2. Open terminal in `flipkart-clone` folder
3. Run: `npm install`
4. Run: `npm start`

## URLs
- User Panel: http://localhost:3000
- Admin Panel: http://localhost:3000/admin  (Password: admin123)
- Admin file: http://localhost:3000/admin.html

## Features
- No hardcoded personal data. User enters own address; default Guest.
- Bottom nav: Home, Account, Cart only.
- Admin is separate file; no admin link in user panel.
- Cookies + localStorage for cart, address, wishlist.
- SQLite DB: products, banners, grab_cards, orders, order_items, settings.
- Admin analytics: Today, Yesterday, Lifetime earnings & orders.
- Preloaded 6 categories, 8 products, 5 banners, 4 grab cards, 2 demo orders.
- Full PDP: 4+ images slider, dynamic +7 days delivery date, warranty/no warranty, reviews, frequently bought together, similar products, all details.
- Cart: Flipkart(count)/Minutes, qty, Remove/Move to Wishlist/Buy Now, save summary.
- Checkout: Address -> Confirm details -> Payments (UPI/Zyndx API).
- Travel button shows "This service is currently unavailable".
