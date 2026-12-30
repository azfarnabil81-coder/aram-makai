# Aram Makai – 3D restaurant reservation site (Sibu, Sarawak)

A 3D table-booking website for **Aram Makai**, a Sarawak fine dining restaurant in Sibu.

© 2026 Aram Makai. This fictional restaurant website is developed to fulfill the requirements of group assignment for subject IMD318

**New to the code? Start with [README-LEARN.md](README-LEARN.md)**, a step-by-step guide with exercises.

Plain HTML + CSS + JavaScript with [Three.js](https://threejs.org) (loaded from a CDN, so an internet connection is needed).

## What it does
- **Home page** (`index.html`) – about us, the team in 3D picture frames that turn towards the mouse, the menu
  with a real photo of every dish, map, opening hours, contact details and log in.
- **Night street** (`reserve.html`) – scroll down a Sibu-style street (pole lamps, shophouses, string lights)
  and glide through the door of the restaurant.
- **Choose a floor and table** – pick date, time and party size, switch between Ground Floor, First Floor
  and the open Rooftop, then click a table in 3D.
- **Sit at the table** – a first-person view with a candle; drag to look around, scroll to zoom.
- **3D menu** – tap a dish to see it on your table. Western and Local each have a 3-course meal
  (Appetizer, Main dish, Dessert) plus Water and drinks, and there are Sets A–D for both.
- **Allergy warnings** – every dish and set lists its allergens. Customers tick their allergies and are warned
  on the menu, before adding a dish and at checkout; the kitchen sees them on the booking.
- **Opening days** – closed days cannot be booked. The owner sets the days, hours, address and contact details in Settings.
- **Checkout** – customer details, order summary with service charge and SST, booking code.
- **Accounts** – customers sign up and log in with email, and need to be logged in to book a table. Looking around in 3D
  does not need an account. Staff and the owner use the Staff tab.
- **My bookings** – booked-on and dining dates, cancel any time before the visit. Online payments are refunded
  in full within 14 days of booking (the number of days is in Settings). A booking can also be
  found with its code and phone number.
- **Reviews** – star rating and comment; the restaurant approves a review before it appears.
- **Admin** (`admin.html`, login needed) – dashboard, reservations and refunds, feedback, floors with a drag-and-drop
  table plan, menu and allergens, Sets A–D, users and settings. Staff accounts only see the dashboard,
  reservations and feedback; the owner sees everything.

## Graphics (smooth on laptops)
The site picks a graphics level automatically: **Smooth** on laptops with built-in graphics
(Intel / AMD integrated, phones) and **HD** on strong graphics cards. Visitors can switch with the
**Graphics: Smooth / HD** button at the top (saved in the browser). Smooth uses smaller textures, cheaper
materials, no real-time shadows (soft contact shadows instead) and lower curve detail. Both levels
merge the scene into few draw calls, share 3 street lights between the lamps and lower the render
resolution automatically if the frame rate drops.

## Logo
`assets/logo.webp` is used for the favicon, the header badge, the loading screen, the admin login
and the lit sign on the 3D restaurant.

## Run it
Open `index.html` in a browser, or serve the folder with any web server
(e.g. put it in `C:\xampp\htdocs\aram-makai` and open `http://localhost/aram-makai/`).

## Data
Everything is saved in the browser's localStorage (`js/store.js`), so the admin page and the
customer page share data on the same browser. For a real launch, connect `js/store.js` to a
server/database. Logins are checked in the browser only, so they are not real security, and accounts,
bookings and reviews exist only on the device where they were made. Payment options are demo only – no real payment is taken.

## Files
| File | What it does |
|---|---|
| `js/realism.js` | noise, procedural textures, reflections (environment map), materials |
| `js/scene-street.js` | sky, road, pole lamps, shophouses, string lights |
| `js/scene-restaurant.js` | restaurant facade and dining room |
| `js/scene-floors.js` | first floor, rooftop and stairs |
| `js/furniture.js` | draped tables, rattan chairs, place settings, candles, pendant lamps |
| `js/home.js`, `css/home.css` | home page |
| `js/team3d.js` | the 3D picture frames on the home page |
| `js/photos.js`, `assets/dishes/` | real dish photos with photographer and licence, listed on `credits.html`. Dishes are square, drinks are tall, and `<id>-lg.webp` is the big photo that opens each course on the home page (list `LEADS` in `js/home.js`) |
| `css/dialogs.css` | the login, bookings and review pop-ups, shared by the home page and the 3D page |
| `js/food3d.js` | tableware, food textures, garnishes, `buildFood()` |
| `js/food-western.js` | cakes, steak, pasta, fish & chips, soup, salad, latte |
| `js/food-local.js` | Mee Kolok, Kampua, Sarawak Laksa, Dian Bian Hu, Kompia, Manok Pansoh, Midin, Umai, Kek Lapis, Teh C Peng, Nasi Goreng Dabai, Gula Apong ice cream |
| `js/food-finedining.js` | the fine dining dishes: wagyu, duck, caviar, linut, empurau, nasi aruk, panna cotta and more |
| `js/drinks.js` | every glass, from one builder and a list of recipes |
| `js/app-scene.js` | scroll camera, table picking, seated view, table spotlight & shadows |
| `js/store.js` | saved data, users, allergens, refund rules |
| `js/app-ui.js` | floor and table list, menu, allergy warnings, cart, checkout |
| `js/app-account.js` | login, my bookings, reviews |
| `js/admin.js`, `js/admin-pages.js`, `js/admin-people.js` | admin pages |
