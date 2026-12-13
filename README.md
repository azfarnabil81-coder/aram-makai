# Aram Makai – 3D restaurant reservation site (Sibu, Sarawak)

A 3D table-booking website for **Aram Makai**, a Sarawak restaurant in Sibu.
Plain HTML + CSS + JavaScript with [Three.js](https://threejs.org) (loaded from a CDN, so an internet connection is needed).

## What it does
- **Night street** – scroll down a Sibu-style street (pole lamps, shophouses, string lights)
  and glide through the door of the restaurant.
- **Choose a table** – pick date, time and party size, then click a table in 3D.
- **Sit at the table** – a first-person view with a candle; drag to look around, scroll to zoom.
- **3D menu** – tap a dish to see it on your table: Western cakes and mains, local favourites
  (Mee Kolok, Sarawak Laksa, Kompia, Manok Pansoh, Midin, Umai, Kek Lapis, Teh C Peng Special…)
  and Sets A–D in both Western and Local versions.
- **Checkout** – customer details, order summary with service charge and SST, booking code.
- **Admin** (`admin.html`, password protected) – dashboard, reservations, drag-and-drop floor plan
  for tables & seats, menu editor, Sets A–D editor and settings.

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
server/database and a proper admin login. Payment options are demo only – no real payment is taken.

## Files
| File | What it does |
|---|---|
| `js/realism.js` | noise, procedural textures, reflections (environment map), materials |
| `js/scene-street.js` | sky, road, pole lamps, shophouses, string lights |
| `js/scene-restaurant.js` | restaurant facade and dining room |
| `js/furniture.js` | draped tables, rattan chairs, place settings, candles, pendant lamps |
| `js/food3d.js` | tableware, food textures, garnishes, `buildFood()` |
| `js/food-western.js` | cakes, steak, pasta, fish & chips, soup, salad, latte |
| `js/food-local.js` | Mee Kolok, Kampua, Sarawak Laksa, Dian Bian Hu, Kompia, Manok Pansoh, Midin, Umai, Kek Lapis, Teh C Peng, Nasi Goreng Dabai, Gula Apong ice cream |
| `js/app-scene.js` | scroll camera, table picking, seated view, table spotlight & shadows |
| `js/app-ui.js` | table list, menu, cart, checkout |
| `js/admin.js`, `js/admin-pages.js` | admin pages |
