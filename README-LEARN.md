# Learn how the Aram Makai website works

This guide explains the code in this folder, step by step. You don't need to know everything first.
Read a part, open the file it talks about, then do the exercise.

**How to use it**

1. Read parts 1 to 3 to see the big picture.
2. Do the easy exercises in part 11.
3. Come back and read one part a day.

Before you change anything, make a copy of the whole folder and practise on the copy.

---

## 1. The three languages

A website is made from three languages. Each one has its own job.

| Language | Its job | Example in this project |
|---|---|---|
| **HTML** | What is on the page | The "Book now!" button in `index.html`, the home page |
| **CSS** | How it looks | The gold colour in `css/style.css` |
| **JavaScript** | What it does | Saving a booking in `js/store.js` |

The 3D part is also JavaScript. It uses a free library called **Three.js**, which draws 3D shapes in the
browser. `reserve.html`, the 3D page, loads it from the internet with this line:

```html
<script src="https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js"></script>
```

## 2. Run it on your computer

Use one of these:

- **VS Code:** install the *Live Server* extension, right-click `index.html`, choose *Open with Live Server*.
  The page reloads every time you save a file.
- **XAMPP:** copy the folder to `C:\xampp\htdocs\aram-makai`, start Apache, open
  `http://localhost/aram-makai/`.

Press **F12** in the browser to open the developer tools. The **Console** tab shows errors in red, with the
file name and line number. When something breaks, look there first.

## 3. What each file does

Read them in this order. The first ones are the easiest.

| Order | File | What it does |
|---|---|---|
| 1 | `index.html`, `css/home.css`, `js/home.js` | The home page: about us, team, menu, map and opening hours. Start here |
| 2 | `reserve.html`, `css/style.css` | The 3D page: text, buttons and empty boxes that JavaScript fills in, and how they look |
| 3 | `js/store.js` | All the data: menu, tables, bookings, users. Also the rules, such as refunds |
| 4 | `js/app-ui.js` | Table list, menu, cart, checkout |
| 5 | `js/app-account.js`, `css/dialogs.css` | Login, My bookings, Reviews: the pop-ups on both pages |
| 6 | `admin.html`, `js/admin.js`, `js/admin-pages.js`, `js/admin-people.js` | The admin page |
| 7 | `js/app-scene.js` | The 3D camera: walking, choosing a table, sitting down |
| 8 | `js/scene-street.js`, `js/scene-restaurant.js`, `js/scene-floors.js` | The street, the restaurant, the upper floors |
| 9 | `js/furniture.js` | Tables, chairs, plates, candles |
| 10 | `js/food3d.js`, `js/food-western.js`, `js/food-local.js`, `js/food-finedining.js`, `js/drinks.js` | The 3D food and drinks |
| 11 | `js/team3d.js` | The 3D picture frames on the home page. A small, separate 3D scene |
| 12 | `js/photos.js`, `credits.html` | The real dish photos, and who took each one |
| 13 | `js/realism.js` | Textures, shiny surfaces and graphics quality. The hardest file |

Every file starts with `(function () {` and ends with `})();`. That keeps its names private, so two files can
both have something called `open` without a clash. A file shares only what it puts on `window`:

| Name | Made in | What it gives the other files |
|---|---|---|
| `AMStore` | `store.js` | Data and rules |
| `AMView` | `app-scene.js` | Control of the 3D view |
| `AMApp` | `app-ui.js` | Messages and dialogs on the customer page |
| `AM3D` | the 3D files | Functions that build 3D objects |

## 4. What happens when the 3D page opens

The order is at the bottom of `reserve.html`:

1. The browser reads the HTML and shows the loading screen with the logo.
2. It loads Three.js, then each file in `js/`.
3. It waits for the fonts and the logo, because they are painted onto the 3D sign.
4. `AMView.init(...)` builds the street, the restaurant and the tables.
5. `AMView.bootUI()` fills in the table list and menu, and makes the buttons work.
6. The loading screen fades out.

## 5. The data: `js/store.js`

All the data is one big JavaScript object. A dish looks like this:

```js
{ id: 'l12', cuisine: 'local', course: 'Dessert', name: 'Gula Apong Ice Cream', price: 8, model: 'icecream',
  desc: 'Nipah palm sugar ice cream, two scoops.', available: true }
```

- `id` is a short unique name. A set or a booking stores the id, not the whole dish.
- `course` is one of `Appetizer`, `Main dish`, `Dessert` or `Water and drinks`. The first three make a 3-course meal.
- `model` says which 3D food to build.

A table is similar. `x` and `z` are its position in metres from the middle of the room:

```js
{ id: 't12', floor: 'f2', name: 'Table 12', seats: 2, shape: 'round', zone: 'Window', x: -7, z: 7, status: 'available' }
```

The object is saved in the browser with **localStorage**, a small storage box that every browser has:

```js
localStorage.setItem(KEY, text);          // save
const raw = localStorage.getItem(KEY);    // read it back
```

Two things to remember:

- **localStorage belongs to one browser on one device.** A booking made on a phone is not on your laptop.
  To share bookings between devices you need a database on a server.
- **The menu in `defaults()` is used only the first time.** After that, the saved copy is used. If you edit a
  price in `store.js` and nothing changes, log in to the admin page and use *Settings > Reset demo data*. This also
  replaces the bookings in that browser.

## 6. The rules

The most useful code to read is often short. This finds a booking that blocks a table:

```js
return d.reservations.find(r =>
  r.tableId === tableId && r.date === date && r.id !== ignoreId &&
  r.status !== 'cancelled' && r.status !== 'completed' &&
  Math.abs(toMin(r.time) - toMin(time)) < 120
) || null;
```

In words: *find a booking for the same table, on the same date, that is still active, less than 120 minutes
away.* If there is one, the table is taken.

The refund rule is in `cancelInfo`:

```js
const deadline = r.createdAt + days * DAY;   // booked on + 14 days
const inWindow = now <= deadline;            // still inside the 14 days?
```

The allergy check compares two lists and keeps what is in both:

```js
S.allergensOf(kind, id).keys.filter(k => st.allergies.includes(k))
```

(The refund example is shortened a little. The full version is in `js/store.js`.)

## 7. How 3D works

You need five things. Think of making a film:

| Three.js word | In a film |
|---|---|
| **Scene** | The stage |
| **Mesh** | A thing on the stage. It has a *geometry* (shape) and a *material* (colour, shine) |
| **Light** | The lamps. Without light, most things look black |
| **Camera** | Where the viewer stands |
| **Renderer** | Takes a picture of the scene, about 60 times a second |

Save this as `practice.html` and open it. It is a complete 3D page: a table with a turning red box on it.

```html
<!DOCTYPE html>
<html>
<body style="margin:0; background:#111">
<script src="https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js"></script>
<script>
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 1.5, 4);          // x = left/right, y = up/down, z = towards you

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(innerWidth, innerHeight);
  document.body.appendChild(renderer.domElement);

  const lamp = new THREE.PointLight(0xffd9a0, 1.5);
  lamp.position.set(2, 3, 3);
  scene.add(lamp);

  const table = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 0.1, 48),               // shape
    new THREE.MeshStandardMaterial({ color: 0x7a4a28 })      // material
  );
  scene.add(table);

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: 0xb3261a }));
  box.position.y = 0.3;
  scene.add(box);

  renderer.setAnimationLoop(() => {        // runs again and again
    box.rotation.y += 0.01;
    renderer.render(scene, camera);
  });
</script>
</body>
</html>
```

The whole restaurant is this idea repeated: a chair is a few cylinders and boxes, and a bowl is a curve spun
around in a circle.

This project uses Three.js version **0.149**. The newest documentation has some different names, for example
`outputColorSpace` where this project says `outputEncoding`.

## 8. How the special parts work

**Walking down the street when you scroll.** `app-scene.js` has a list of camera stops. `p` is how far you
have scrolled, from 0 (top) to 1 (bottom):

```js
{ p: 0.00, pos: [0, 1.7, 60], look: [0, 3.4, 0] },     // far down the street
{ p: 0.64, pos: [0, 1.9, -11], look: [0, 2.4, -26] },  // in front of the door
{ p: 1.00, pos: [0, 15.5, -25.2], look: [0, 0, -33.4] } // above the tables
```

The camera slides along a smooth curve between the stops.

**Clicking a table.** The screen is flat but the room is 3D. The code shoots an invisible line from the camera
through the mouse and checks which table it hits. This is called *raycasting*:

```js
ray.setFromCamera(mouse, camera);
const hits = ray.intersectObjects(tables.items.map(i => i.hit), false);
```

**Sitting down.** The code finds a chair and slides the camera to it. When you drag the mouse, only the
camera's direction changes.

**Food.** Every dish is a function that adds shapes to a group. `buildFood(item)` in `food3d.js` looks at
`item.model` and calls the function with that name. For `model: 'icecream'` it calls `F.icecream`.

**Textures.** There are no photos of wood or bread. The code draws them on a hidden canvas with lines and dots,
then wraps that picture around the shape. The logo is the only image file.

## 9. Follow one booking from start to finish

Open the files and follow along:

1. You click a table. `V.onTableClick` calls `chooseTable(id)` in `app-ui.js`. If you are not logged in, `withLogin()` in
   `app-account.js` opens the login box first, then carries on.
2. `tableState(t)` checks that it is free, big enough and not closed.
3. `V.sitAt(id)` in `app-scene.js` moves the camera to the chair.
4. You press **+ Add**. `changeQty(...)` checks your allergies, then puts the dish in `st.cart`.
5. You press **Reserve & checkout**. `openCheckout()` writes the form and the total.
6. You press **Confirm reservation**. `confirmBooking()` checks the name, the phone, the time, and that nobody
   took the table meanwhile.
7. It makes a booking object and saves it:

   ```js
   data.reservations.push(r);
   S.save(data);
   ```

8. The admin page reads the same data. In `admin.js`, `resTable(...)` turns each booking into a table row.

## 10. How the pages are drawn

Most screens follow the same three steps. Learn this once and you can read almost every page file.

```js
el.innerHTML = `<h1>Feedback</h1> ... ${list.map(f => `<p>${esc(f.comment)}</p>`).join('')}`; // 1. write the HTML
button.addEventListener('click', () => { ... });                                             // 2. listen for clicks
A.save('Reply saved'); A.go('feedback');                                                     // 3. save, then draw again
```

`esc(...)` is important. It turns `<` into harmless text. Without it, someone could type code into a review and
the page would run it.

## 11. Exercises

Do them in order. Save the file and refresh the page after each one. If you don't see the change, press
**Ctrl + F5**.

### Easy

**1. Change the main colour.** In `css/home.css`, near the top, change `--gold: #f2b45c;` to
`--gold: #5fd39a;`. One line changes the whole home page, because every gold thing uses `var(--gold)`. Do the same in
`css/style.css` to change the 3D page.

**2. Change the welcome text.** In `index.html`, find `Come, let’s eat.` and write your own.

**3. Start higher.** In `js/app-scene.js`, find `const KEYS`. In the first line, change `pos: [0, 1.7, 60]` to
`pos: [0, 12, 60]`. Now you start above the street.

### Medium

**4. Add a street lamp.** In `js/scene-street.js`, find `const spots = [[-1, 52]`. Each pair is a side
(`-1` left, `1` right) and a distance. Add `[1, 30]` to the list.

**5. Change a rule.** In `js/store.js`, find `< 120` in `bookingFor` and change it to `< 60`. Now a table is
free again one hour after a booking instead of two.

### Harder

**6. Make your own 3D dish.** Two files to edit.

In `js/food-local.js`, find the line `/* ---------- Kompia ---------- */` and paste this above it:

```js
  /* ---------- Ais kacang ---------- */
  F.aiskacang = function (g) {
    F.bowl(g, 0.08, 0.05);                                                          // bowl: radius, height
    mesh(g, F.blob(0.06, 0.006, 60, 1, 0.9), R.matte('#f4f8ff'), [0, 0.06, 0]);     // shaved ice
    F.pool(g, 0.03, R.glossy('#b3203a', 0.2), [0, 0.108, 0], 3);                    // red syrup
    for (let i = 0; i < 12; i++) {                                                  // corn and red beans in a ring
      const angle = i / 12 * Math.PI * 2;
      mesh(g, F.sphere(0.006), R.matte(i % 2 ? '#e8c33a' : '#5a1f1a'),
        [Math.cos(angle) * 0.046, 0.097, Math.sin(angle) * 0.046]);
    }
  };
```

In `js/admin-pages.js`, find `icecream: 'Ice cream',` and add this after it:

```js
aiskacang: 'Ais kacang',
```

Now log in to the admin page, go to **Menu > Local > + Add dish**, choose *Ais kacang* as the 3D model, tick its
allergens and save. It appears on the customer menu, and in 3D on the table.

Then experiment. Change the colours, add more beans, make the ice taller. All sizes are in metres, so `0.06` is
6 cm.

**7. Read a function and explain it.** Choose `tableState` in `js/app-ui.js`. Write down, in your own words, what
every line does. If you can explain it, you understand it.

## 12. Two real bugs from this project

Fixing bugs teaches more than writing new code.

- **Bookings disappeared.** The admin page kept a copy of the data in memory. If the page was asleep in another
  tab, its copy got old, and saving it wiped the newer booking. The fix is `refresh()` in `store.js`: read the
  newest data before showing or saving. *Lesson: when two pages share data, check that your copy is still fresh.*
- **The site was slow on a laptop.** Every plate, chair leg and fork was drawn separately. The fix was to join
  shapes with the same material into one (`mergeByMaterial` in `realism.js`), use fewer lights and use smaller
  textures. *Lesson: measure first, then fix the thing that costs the most.*

## 13. When something doesn't work

| Problem | Try this |
|---|---|
| My change doesn't show | Press **Ctrl + F5**. For menu or table data, see part 5 |
| The page stays on the loading screen | Press **F12** and read the red error. It is often a missing `)` or `,` |
| It broke and I don't know why | Undo with **Ctrl + Z**, or copy the file back from your backup |
| The 3D is slow | Click the **Graphics** button at the top until it says *Smooth* |
| My booking isn't on the admin page | Open the admin page in the same browser. See part 5 |

## 14. Put your changes online

In `index.html`, `reserve.html`, `credits.html` and `admin.html`, the files are loaded with a version number, such as `?v=11`. After you change a CSS
or JS file, use find and replace to raise the number in all four pages. This makes visitors' browsers get the new file.

Then, in a terminal inside this folder:

```powershell
git add -A
git commit -m "Say what you changed"
git push
```

The live site updates about a minute later.

## 15. Word list

| Word | Meaning |
|---|---|
| **Variable** | A name for a value: `const price = 8` |
| **Function** | A set of steps with a name, which you can run again and again |
| **Array** | A list: `['gluten', 'egg']` |
| **Object** | One thing with named parts: `{ name: 'Table 1', seats: 2 }` |
| **Event** | Something that happens, such as a click or a scroll |
| **DOM** | The page as JavaScript sees it. `document.querySelector('#toast')` finds one part of it |
| **`map`** | Makes a new list by changing every item |
| **`filter`** | Makes a new list with only some of the items |
| **`async` / `await`** | Wait for something slow, such as checking a password, without freezing the page |
| **Hash** | A scrambled form of a password that can be checked but not easily turned back |
| **Mesh** | One 3D object: a shape plus a material |
| **Texture** | A picture wrapped around a 3D shape |

## 16. Where to learn more

- [MDN: Learn web development](https://developer.mozilla.org/en-US/docs/Learn_web_development) for HTML, CSS and
  JavaScript, free and from the beginning
- [Three.js manual](https://threejs.org/manual/) for 3D
- [GitHub: Get started](https://docs.github.com/en/get-started) for Git and GitHub

A good order: HTML and CSS first, then JavaScript lists, functions and events, then Three.js.
