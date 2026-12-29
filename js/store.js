/* =========================================================
   Aram Makai – shared data store
   All data lives in the browser's localStorage so the customer
   page and the admin page stay in sync without a server.
   ========================================================= */
(function () {
  const KEY = 'aramMakai.data.v1';
  const SESSION = 'aramMakai.session';
  const DEFAULT_ADMIN_HASH = '0519ce27e47fd13fad1e1e15e17352143bec1875cf47e6d6477a1f0210f16f04';
  const DAY = 86400000;

  /* allergens a dish can be marked with (admin > Menu) */
  const ALLERGENS = {
    gluten: 'Gluten', dairy: 'Dairy', egg: 'Egg', fish: 'Fish', shellfish: 'Shellfish',
    peanut: 'Peanut', nuts: 'Tree nuts', soy: 'Soy', sesame: 'Sesame'
  };
  /* the order courses appear in: a 3-course meal, then drinks */
  const COURSES = ['Appetizer', 'Main dish', 'Dessert', 'Water and drinks'];

  /* starting values, based on how each dish is usually made – the kitchen should check them */
  const DISH_ALLERGENS = {
    w1: ['gluten', 'dairy', 'egg'], w2: ['gluten', 'dairy', 'egg'], w3: ['gluten', 'dairy', 'egg'], w4: ['gluten', 'dairy', 'egg'],
    w5: ['gluten', 'dairy', 'egg'], w6: ['gluten', 'dairy', 'egg'], w7: ['nuts', 'dairy', 'egg'], w8: ['gluten', 'dairy', 'egg'],
    w9: ['gluten', 'dairy', 'soy'], w10: ['gluten', 'dairy', 'egg'], w11: ['fish', 'gluten', 'egg'], w12: ['gluten', 'dairy'],
    w13: ['fish', 'gluten', 'dairy', 'egg'], w14: ['dairy'],
    l1: ['gluten', 'egg', 'soy'], l2: ['gluten', 'soy'], l3: ['shellfish', 'peanut', 'egg', 'sesame'], l4: ['gluten', 'sesame'],
    l5: ['fish', 'shellfish'], l6: [], l7: ['shellfish'], l8: ['fish'], l9: ['gluten', 'dairy', 'egg'], l10: ['dairy'],
    l11: ['egg', 'soy'], l12: ['dairy'],
    w15: ['gluten', 'dairy', 'egg'], w16: [], w17: ['dairy'], w18: ['gluten', 'dairy', 'egg'], w19: ['dairy', 'egg'],
    w20: ['dairy', 'egg'], w21: ['gluten', 'dairy', 'egg'], w22: ['gluten'], w23: ['fish', 'gluten', 'dairy', 'egg'],
    w24: ['dairy'], w25: [], w26: [], w27: [], w28: [],
    l13: ['fish', 'shellfish'], l14: ['fish'], l15: ['fish', 'shellfish'], l16: ['fish', 'shellfish'], l17: ['fish'], l18: [],
    l19: ['fish', 'egg'], l20: ['shellfish', 'peanut', 'egg', 'sesame'], l21: ['dairy'], l22: ['gluten', 'dairy', 'egg'], l23: ['egg'],
    l24: ['dairy'], l25: [], l26: [], l27: ['dairy'], l28: [], l29: []
  };

  /* contact details and opening hours every new visitor sees */
  const ADDRESS = 'Dataran Sibu Phase 2, 96000 Sibu, Sarawak';
  const DIRECTIONS = 'By the river at Sibu Town Square, near Sibu Central Market.', MAP_PLACE = 'Sibu Town Square Phase 2, Sibu, Sarawak';
  const PHONE = '+60 11-1439 9511', EMAIL = 'arammakai@gmail.com';
  const OPEN_DAYS = [2, 3, 4, 5, 6, 0]; // 0 = Sunday ... 6 = Saturday; closed on Monday
  const TIME_SLOTS = ['18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30'];
  const fridayMorning = () => ({ days: [5], openTime: '09:00', closeTime: '12:00', timeSlots: ['09:00', '09:30', '10:00', '10:30'] }); // on top of the evening

  /* floors, bottom to top. style: indoor = a room, rooftop = open-air deck */
  function defaultFloors() {
    return [
      { id: 'f1', name: 'Ground Floor', style: 'indoor' },
      { id: 'f2', name: 'First Floor', style: 'indoor' },
      { id: 'f3', name: 'Rooftop', style: 'rooftop' }
    ];
  }
  function upperTables() {
    return [
      { id: 't12', floor: 'f2', name: 'Table 12', seats: 2, shape: 'round', zone: 'Window', x: -7, z: 7, status: 'available' },
      { id: 't13', floor: 'f2', name: 'Table 13', seats: 2, shape: 'round', zone: 'Window', x: 0, z: 7, status: 'available' },
      { id: 't14', floor: 'f2', name: 'Table 14', seats: 2, shape: 'round', zone: 'Window', x: 7, z: 7, status: 'available' },
      { id: 't15', floor: 'f2', name: 'Table 15', seats: 4, shape: 'square', zone: 'Lounge', x: -7, z: 0, status: 'available' },
      { id: 't16', floor: 'f2', name: 'Table 16', seats: 6, shape: 'round', zone: 'Lounge', x: 0, z: 0, status: 'available' },
      { id: 't17', floor: 'f2', name: 'Table 17', seats: 4, shape: 'square', zone: 'Lounge', x: 7, z: 0, status: 'available' },
      { id: 't18', floor: 'f2', name: 'Family Table', seats: 10, shape: 'long', zone: 'Private', x: 4, z: -7.5, status: 'available' },
      { id: 't19', floor: 'f3', name: 'Table 19', seats: 2, shape: 'round', zone: 'Street view', x: -8, z: 8, status: 'available' },
      { id: 't20', floor: 'f3', name: 'Table 20', seats: 2, shape: 'round', zone: 'Street view', x: 0, z: 8, status: 'available' },
      { id: 't21', floor: 'f3', name: 'Table 21', seats: 2, shape: 'round', zone: 'Street view', x: 8, z: 8, status: 'available' },
      { id: 't22', floor: 'f3', name: 'Table 22', seats: 4, shape: 'round', zone: 'Under the stars', x: -5, z: 0.5, status: 'available' },
      { id: 't23', floor: 'f3', name: 'Table 23', seats: 4, shape: 'round', zone: 'Under the stars', x: 5, z: 0.5, status: 'available' },
      { id: 't24', floor: 'f3', name: 'Table 24', seats: 6, shape: 'long', zone: 'Under the stars', x: 3, z: -7, status: 'available' }
    ];
  }

  /* the fine dining menu. unit = what the price is for, when it is not one portion */
  function fineDiningMenu() {
    const it = (id, course, name, price, model, desc, more) => Object.assign({ id, cuisine: id[0] === 'w' ? 'western' : 'local', course, name, price, model, desc, available: true }, more);
    const A = 'Appetizer', M = 'Main dish', D = 'Dessert', W = 'Water and drinks', glass = o => ({ opts: o });
    return [
      // ---- Western ----
      it('w15', A, 'Homemade Croissant with Nyonya Butter', 30, 'croissant', 'Flaky croissant baked in house, served warm with our Nyonya butter.'),
      it('w18', A, 'Crispy Buttermilk Chicken Wing', 48, 'wings', 'Buttermilk-soaked wings, fried crisp, with a house dip and lemon.'),
      it('w19', A, 'Truffle Fries', 24, 'trufflefries', 'Hand-cut fries, shaved truffle, parmesan and aioli.'),
      it('w22', A, 'Beef Bone Marrow', 67, 'bonemarrow', 'Roasted marrow bones, sea salt, parsley salad and toast.'),
      it('w23', A, 'Siberian Caviar', 200, 'caviar', 'Served on ice with warm blinis and sour cream.', { unit: '30 g' }),
      it('w16', M, 'Japan A5 Miyazaki Wagyu Ribeye', 190, 'wagyu', 'Seared over charcoal and sliced, with sea salt and roasted garlic.', { unit: '100 g' }),
      it('w17', M, 'Firewood Duck Breast', 168, 'duck', 'Cooked over firewood, crisp skin, carrot purée and cherry jus.'),
      it('w20', D, 'Chocolate Mousse with Caramel Drizzle', 37, 'mousse', 'Dark chocolate mousse, warm caramel and chocolate curls.'),
      it('w21', D, 'Ice Cream with Homemade Cookie', 16, 'cookieice', 'Vanilla ice cream with chocolate chip cookies from our oven.'),
      it('w24', W, 'Roy Rogers with Ice Cream', 18, 'drink', 'Cola and grenadine, topped with vanilla ice cream and a cherry.', glass({ kind: 'royrogers' })),
      it('w25', W, 'Sparkling Water with Lemon', 12, 'drink', 'Chilled sparkling water, fresh lemon.', glass({ kind: 'sparkling' })),
      it('w26', W, 'Berry and Mint Mocktail', 23, 'drink', 'Mixed berries, fresh mint, lime and soda.', glass({ kind: 'berrymint' })),
      it('w27', W, 'Pineapple Margarita', 26, 'drink', 'Pineapple and lime, shaken cold, with a salted rim.', glass({ kind: 'margarita' })),
      it('w28', W, 'Fruit Punch and Lemonade', 20, 'drink', 'Fruit punch poured over cloudy lemonade.', glass({ kind: 'punch' })),

      // ---- Local (Sarawak) ----
      it('l13', A, 'Pais Ikan', 28, 'pais', 'Spiced fish wrapped in banana leaf and grilled.'),
      it('l14', A, 'Kasam Ensabi', 18, 'kasam', 'Iban pickled mustard greens, stir-fried with chilli and anchovies.'),
      it('l15', A, 'Linut', 20, 'linut', 'Melanau sago, twirled on a bamboo fork and dipped in sambal.'),
      it('l16', A, 'Sambal Tahai', 22, 'tahai', 'Small smoked fish pounded with chilli, shallot and lime.'),
      it('l17', M, 'Ikan Empurau Panggang', 288, 'empurau', 'Sarawak’s most prized river fish, grilled whole over charcoal.'),
      it('l18', M, 'Labo Belatuh Inspired Smoked Beef', 88, 'smokedbeef', 'Our take on the Kelabit smoked meat dish: slow-smoked beef with lemongrass.'),
      it('l19', M, 'Nasi Aruk with Grilled Fish', 58, 'nasiaruk', 'Sarawak Malay fried rice cooked without oil, with anchovies and grilled fish.'),
      it('l20', M, 'Deconstructed Laksa Sarawak', 48, 'deconlaksa', 'Noodles, prawns, omelette and sambal, with the laksa broth to pour yourself.'),
      it('l21', D, 'Gula Apong Panna Cotta', 24, 'pannacotta', 'Set cream with nipah palm sugar syrup and coconut crumble.'),
      it('l22', D, 'Kek Lapis Sarawak Modern', 26, 'lapismodern', 'Sarawak layer cake in a new pattern, with vanilla cream.'),
      it('l23', D, 'Tebaloi Sago Dessert', 22, 'tebaloi', 'Sago pearls in coconut milk and gula apong with crisp tebaloi.'),
      it('l24', W, 'Gula Apong Cream Soda', 16, 'drink', 'Nipah palm sugar, soda and a cap of cream.', glass({ kind: 'creamsoda' })),
      it('l25', W, 'Kedondong Citrus Cooler', 15, 'drink', 'Fresh kedondong juice with lime over ice.', glass({ kind: 'kedondong' })),
      it('l26', W, 'Sarawak Pineapple Sparkler', 16, 'drink', 'Sarawak pineapple, soda and a little chilli salt.', glass({ kind: 'pineapple' })),
      it('l27', W, 'Dabai Velvet', 18, 'drink', 'Creamy blended dabai, the black olive of Sibu.', glass({ kind: 'dabai' })),
      it('l28', W, 'Roselle Borneo Fizz', 15, 'drink', 'Roselle flower, citrus and bubbles.', glass({ kind: 'roselle' })),
      it('l29', W, 'Pandan Coconut Essence', 16, 'drink', 'Young coconut water, coconut milk and fresh pandan.', glass({ kind: 'pandan' }))
    ];
  }

  /* Caesar salad opens the Western list */
  const saladFirst = menu => menu.sort((a, b) => (b.id === 'w13') - (a.id === 'w13'));

  /* local date as yyyy-mm-dd: today, today + offsetDays, or the day of a timestamp */
  function today(offsetDays, from) {
    const d = from ? new Date(from) : new Date();
    d.setDate(d.getDate() + (offsetDays || 0));
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  /* ---------- default data ---------- */
  function defaults() {
    return {
      rev: 4,
      settings: {
        name: 'Aram Makai',
        tagline: 'Sarawak flavours under the Sibu night lights',
        address: ADDRESS,
        directions: DIRECTIONS, mapPlace: MAP_PLACE, // mapPlace is what Google Maps searches for
        phone: PHONE,
        email: EMAIL,
        openDays: OPEN_DAYS.slice(),
        openTime: '18:00', closeTime: '23:00',
        timeSlots: TIME_SLOTS.slice(),
        morning: fridayMorning(), // a second session on some days
        refundDays: 14, // cancel within this many days of booking for a full refund
        deposit: 20,
        serviceCharge: 10,
        sst: 6
      },

      floors: defaultFloors(),

      /* x / z are metres from the centre of the dining room
         (x: -11..11 left/right, z: -11..11 back/front, front = entrance) */
      tables: [
        { id: 't1', name: 'Table 1', seats: 2, shape: 'round', zone: 'Window', x: -8, z: 6.5, status: 'available' },
        { id: 't2', name: 'Table 2', seats: 4, shape: 'square', zone: 'Window', x: -8, z: 1, status: 'available' },
        { id: 't3', name: 'Table 3', seats: 4, shape: 'square', zone: 'Window', x: -8, z: -4.5, status: 'available' },
        { id: 't4', name: 'Table 4', seats: 2, shape: 'round', zone: 'Main Hall', x: -3.6, z: 4, status: 'available' },
        { id: 't5', name: 'Table 5', seats: 4, shape: 'round', zone: 'Main Hall', x: -3.6, z: -1.5, status: 'available' },
        { id: 't6', name: 'Table 6', seats: 2, shape: 'round', zone: 'Main Hall', x: 3.6, z: 4, status: 'available' },
        { id: 't7', name: 'Table 7', seats: 4, shape: 'round', zone: 'Main Hall', x: 3.6, z: -1.5, status: 'available' },
        { id: 't8', name: 'Table 8', seats: 2, shape: 'round', zone: 'Window', x: 8, z: 6.5, status: 'available' },
        { id: 't9', name: 'Table 9', seats: 4, shape: 'square', zone: 'Window', x: 8, z: 1, status: 'available' },
        { id: 't10', name: 'Table 10', seats: 4, shape: 'square', zone: 'Window', x: 8, z: -4.5, status: 'closed' },
        { id: 't11', name: 'Longhouse Table', seats: 8, shape: 'long', zone: 'VIP', x: 0, z: -8, status: 'available' }
      ].map(t => Object.assign({ floor: 'f1' }, t)).concat(upperTables()),

      /* model = which 3D model to build (see food3d.js) */
      menu: saladFirst(fineDiningMenu().concat([
        // ---- Western ----
        { id: 'w1', cuisine: 'western', course: 'Dessert', name: 'Chocolate Lava Cake', price: 18, model: 'lavacake', desc: 'Warm molten centre, vanilla ice cream, berries.', available: true },
        { id: 'w2', cuisine: 'western', course: 'Dessert', name: 'Strawberry Shortcake', price: 16, model: 'slice', opts: { sponge: '#f3d9a4', cream: '#fff6ea', top: '#e2304a' }, desc: 'Light sponge, fresh cream and strawberries.', available: true },
        { id: 'w3', cuisine: 'western', course: 'Dessert', name: 'Red Velvet Cake', price: 17, model: 'slice', opts: { sponge: '#9e1328', cream: '#fbf2e4', top: '#fbf2e4' }, desc: 'Cocoa red velvet layered with cream cheese frosting.', available: true },
        { id: 'w4', cuisine: 'western', course: 'Dessert', name: 'Blueberry Cheesecake', price: 19, model: 'cheesecake', desc: 'Baked New York cheesecake with blueberry compote.', available: true },
        { id: 'w5', cuisine: 'western', course: 'Dessert', name: 'Tiramisu', price: 18, model: 'tiramisu', desc: 'Espresso-soaked ladyfingers, mascarpone, cocoa.', available: true },
        { id: 'w6', cuisine: 'western', course: 'Dessert', name: 'Black Forest Cake (Whole)', price: 88, model: 'cake', opts: { body: '#3b1f17', cream: '#fff4ea', cherry: '#b0102a' }, desc: 'Whole celebration cake, serves 6–8. Order a day ahead.', available: true },
        { id: 'w7', cuisine: 'western', course: 'Dessert', name: 'French Macarons (6 pcs)', price: 22, model: 'macaron', desc: 'Pistachio, raspberry, vanilla, lemon, chocolate, lavender.', available: true },
        { id: 'w8', cuisine: 'western', course: 'Dessert', name: 'Vanilla Cupcakes (3 pcs)', price: 15, model: 'cupcake', desc: 'Buttercream swirls with sprinkles.', available: true },
        { id: 'w9', cuisine: 'western', course: 'Main dish', name: 'Grilled Ribeye Steak', price: 68, model: 'steak', desc: '250g ribeye, black pepper sauce, fries, greens.', available: true },
        { id: 'w10', cuisine: 'western', course: 'Main dish', name: 'Spaghetti Carbonara', price: 32, model: 'pasta', desc: 'Creamy egg yolk sauce, beef bacon, parmesan.', available: true },
        { id: 'w11', cuisine: 'western', course: 'Main dish', name: 'Fish & Chips', price: 30, model: 'fishchips', desc: 'Beer-battered dory, chunky fries, tartare.', available: true },
        { id: 'w12', cuisine: 'western', course: 'Appetizer', name: 'Cream of Mushroom Soup', price: 14, model: 'soup', opts: { broth: '#cdb38a' }, desc: 'Wild mushroom, truffle oil, garlic bread.', available: true },
        { id: 'w13', cuisine: 'western', course: 'Appetizer', name: 'Caesar Salad', price: 32, model: 'salad', desc: 'Romaine, croutons, parmesan, Caesar dressing.', available: true },
        { id: 'w14', cuisine: 'western', course: 'Water and drinks', name: 'Café Latte', price: 12, model: 'coffee', desc: 'Double shot espresso with steamed milk.', available: true },

        // ---- Local (Sarawak / Sibu) ----
        { id: 'l1', cuisine: 'local', course: 'Main dish', name: 'Mee Kolok', price: 9, model: 'noodles', opts: { noodle: '#e8bf55' }, desc: 'Springy dry noodles, char siu, minced meat, sawi.', available: true },
        { id: 'l2', cuisine: 'local', course: 'Main dish', name: 'Kampua Mee (Sibu)', price: 8, model: 'noodles', opts: { style: 'kampua' }, desc: 'Sibu Foochow noodles tossed in shallot oil and red char siu sauce.', available: true },
        { id: 'l3', cuisine: 'local', course: 'Main dish', name: 'Sarawak Laksa', price: 14, model: 'laksa', opts: { broth: '#c9662c' }, desc: 'Rich sambal laksa paste, prawns, omelette strips, lime.', available: true },
        { id: 'l4', cuisine: 'local', course: 'Appetizer', name: 'Kompia (5 pcs)', price: 6, model: 'kompia', desc: 'Sibu’s Foochow sesame bread, baked in a clay oven.', available: true },
        { id: 'l5', cuisine: 'local', course: 'Main dish', name: 'Dian Bian Hu', price: 10, model: 'laksa', opts: { broth: '#e8dcbf', plain: true }, desc: 'Foochow rice-flour “pot-side” noodles in seafood broth.', available: true },
        { id: 'l6', cuisine: 'local', course: 'Main dish', name: 'Manok Pansoh', price: 28, model: 'bamboo', desc: 'Iban chicken cooked in bamboo with tapioca leaves.', available: true },
        { id: 'l7', cuisine: 'local', course: 'Appetizer', name: 'Midin Belacan', price: 15, model: 'midin', desc: 'Stir-fried Sarawak jungle fern with shrimp paste.', available: true },
        { id: 'l8', cuisine: 'local', course: 'Appetizer', name: 'Umai Ikan', price: 18, model: 'umai', desc: 'Melanau raw fish salad with lime, chilli and shallots.', available: true },
        { id: 'l9', cuisine: 'local', course: 'Dessert', name: 'Kek Lapis Sarawak', price: 12, model: 'keklapis', desc: 'Famous colourful layered cake, two slices.', available: true },
        { id: 'l10', cuisine: 'local', course: 'Water and drinks', name: 'Teh C Peng Special', price: 7, model: 'tea3', desc: 'Three-layer iced tea: gula apong, evaporated milk, tea.', available: true },
        { id: 'l11', cuisine: 'local', course: 'Main dish', name: 'Nasi Goreng Dabai', price: 16, model: 'friedrice', desc: 'Fried rice with Sibu’s famous dabai fruit.', available: true },
        { id: 'l12', cuisine: 'local', course: 'Dessert', name: 'Gula Apong Ice Cream', price: 8, model: 'icecream', desc: 'Nipah palm sugar ice cream, two scoops.', available: true }
      ]).map(m => Object.assign(m, { allergens: DISH_ALLERGENS[m.id].slice() }))),

      sets: [
        { id: 'WA', code: 'A', cuisine: 'western', name: 'Sweet Tooth', price: 45, items: ['w2', 'w7', 'w14'], desc: 'Strawberry shortcake, macarons and a latte.' },
        { id: 'WB', code: 'B', cuisine: 'western', name: 'Steakhouse Night', price: 85, items: ['w12', 'w9', 'w1', 'w14'], desc: 'Soup, ribeye steak, lava cake and a latte.' },
        { id: 'WC', code: 'C', cuisine: 'western', name: 'Pasta & Tiramisu', price: 52, items: ['w13', 'w10', 'w5', 'w14'], desc: 'Caesar salad, carbonara, tiramisu and a latte.' },
        { id: 'WD', code: 'D', cuisine: 'western', name: 'Cake Lovers (for 2)', price: 99, items: ['w6', 'w4', 'w8', 'w14'], desc: 'Whole Black Forest, cheesecake, cupcakes and latte.' },
        { id: 'LA', code: 'A', cuisine: 'local', name: 'Sibu Morning', price: 18, items: ['l2', 'l4', 'l10'], desc: 'Kampua mee, kompia and Teh C Peng Special.' },
        { id: 'LB', code: 'B', cuisine: 'local', name: 'Kolok Classic', price: 22, items: ['l1', 'l9', 'l10'], desc: 'Mee kolok, kek lapis and Teh C Peng Special.' },
        { id: 'LC', code: 'C', cuisine: 'local', name: 'Taste of Sarawak', price: 48, items: ['l3', 'l7', 'l8', 'l10'], desc: 'Sarawak laksa, midin, umai and Teh C Peng.' },
        { id: 'LD', code: 'D', cuisine: 'local', name: 'Longhouse Feast (for 2)', price: 88, items: ['l6', 'l11', 'l7', 'l9', 'l10'], desc: 'Manok pansoh, nasi goreng dabai, midin, kek lapis, tea.' }
      ],

      reservations: [
        {
          id: 'AM-7K2QD', tableId: 't2', name: 'Demo Guest', phone: '012-0000000', email: '', guests: 3,
          date: today(0), time: '19:30', notes: 'Birthday – please prepare a candle.',
          lines: [{ kind: 'set', id: 'LC', qty: 1 }, { kind: 'item', id: 'w6', qty: 1 }],
          subtotal: 136, total: 157.08, payment: 'Pay at restaurant', status: 'confirmed', createdAt: Date.now() - 86400000
        },
        {
          id: 'AM-P3XW9', tableId: 't7', name: 'Sample Booking', phone: '013-0000000', email: '', guests: 4,
          date: today(1), time: '20:00', notes: '',
          lines: [{ kind: 'set', id: 'WB', qty: 2 }],
          subtotal: 170, total: 196.35, payment: 'Online (demo)', status: 'pending', createdAt: Date.now() - 3600000
        }
      ],

      users: [adminUser(DEFAULT_ADMIN_HASH)],
      feedback: []
    };
  }

  /* the owner account; 'aram-makai:' is the salt the first version of the site used */
  function adminUser(hash) {
    return { id: 'u-admin', role: 'admin', name: 'Restaurant Admin', login: 'admin', phone: '', algo: 'sha256', salt: 'aram-makai:', hash, active: true, allergies: [], createdAt: Date.now() };
  }

  /* ---------- load / save ---------- */
  let cache = null;
  let seen = null; // the saved text this page last read or wrote

  function write() {
    const text = JSON.stringify(cache);
    try { localStorage.setItem(KEY, text); seen = text; } catch (e) { console.warn('Could not save', e); }
  }

  function load() {
    if (cache) return cache;
    try {
      const raw = localStorage.getItem(KEY);
      cache = raw ? JSON.parse(raw) : null; seen = raw;
    } catch (e) { cache = null; }
    if (!cache || !cache.tables || !cache.menu) {
      cache = defaults();
      persist();
    }
    if (upgrade(cache)) write();
    return cache;
  }

  /* bring data saved by older versions of the site up to date; returns true if anything changed */
  function upgrade(d) {
    let changed = false;
    const st = d.settings || (d.settings = {});
    if (!Array.isArray(d.users)) { // single admin password -> user accounts
      let hash = st.adminHash;
      if (!hash) hash = st.adminPin == null || String(st.adminPin) === '1234' ? DEFAULT_ADMIN_HASH : sha256('aram-makai:' + st.adminPin);
      d.users = [adminUser(hash)]; delete st.adminHash; delete st.adminPin; changed = true;
    }
    if (!Array.isArray(d.feedback)) { d.feedback = []; changed = true; }
    if (!Array.isArray(d.reservations)) { d.reservations = []; changed = true; }
    if (st.refundDays == null) { st.refundDays = 14; changed = true; }
    if (!Array.isArray(d.floors) || !d.floors.length) { // one room -> several floors
      d.floors = defaultFloors();
      d.tables.forEach(t => { t.floor = t.floor || 'f1'; });
      upperTables().forEach(t => { if (!d.tables.some(x => x.id === t.id)) d.tables.push(t); });
      d.menu.forEach(m => { if (m.allergens === undefined && DISH_ALLERGENS[m.id]) m.allergens = DISH_ALLERGENS[m.id].slice(); });
      changed = true;
    }
    d.tables.forEach(t => { if (!d.floors.some(f => f.id === t.floor)) { t.floor = d.floors[0].id; changed = true; } });
    if (!(d.rev >= 2)) { // the home page and fine dining menu
      if (st.address === 'Sibu, Sarawak, Malaysia') st.address = ADDRESS;
      if (!st.phone || st.phone === '+60 84-xxx xxx') st.phone = PHONE;
      if (st.email == null) st.email = EMAIL;
      if (st.directions == null) { st.directions = DIRECTIONS; st.mapPlace = MAP_PLACE; }
      if (!Array.isArray(st.openDays)) st.openDays = OPEN_DAYS.slice();
      st.openTime = st.openTime || '18:00'; st.closeTime = st.closeTime || '23:00'; delete st.openHours;
      if ((st.timeSlots || []).join() === '17:00,17:30,18:00,18:30,19:00,19:30,20:00,20:30,21:00,21:30,22:00') st.timeSlots = TIME_SLOTS.slice();
      const now = { Starter: 'Appetizer', Snack: 'Appetizer', Side: 'Appetizer', Main: 'Main dish', Drink: 'Water and drinks' };
      d.menu.forEach(m => { m.course = now[m.course] || m.course; if (m.id === 'w13' && m.price === 20) m.price = 32; });
      d.menu = saladFirst(fineDiningMenu().filter(m => !d.menu.some(x => x.id === m.id)).map(m => Object.assign(m, { allergens: DISH_ALLERGENS[m.id].slice() })).concat(d.menu));
      d.rev = 2; changed = true;
    }
    if (d.rev < 3) { // the real phone and email replace the placeholders, unless the owner typed something else
      if (['+60 84-000 000', '+60 84-xxx xxx', ''].includes(st.phone || '')) st.phone = PHONE;
      if (['hello@arammakai.example', ''].includes(st.email || '')) st.email = EMAIL;
      d.rev = 3; changed = true;
    }
    if (d.rev < 4) { // the right name of the square, and the Friday morning session
      if (st.address) st.address = st.address.replace('Pantaran Sibu', 'Dataran Sibu');
      if (!st.morning) st.morning = fridayMorning();
      d.rev = 4; changed = true;
    }
    // Kampua gets its red char siu sauce description
    const kp = d.menu.find(m => m.id === 'l2');
    if (kp && kp.desc === 'Sibu Foochow signature noodles tossed in shallot oil.') {
      kp.desc = 'Sibu Foochow noodles tossed in shallot oil and red char siu sauce.'; kp.opts = { style: 'kampua' }; changed = true;
    }
    return changed;
  }

  /* ---------- passwords ---------- */
  function sha256(text) { // small pure-JS version, used when crypto.subtle is unavailable (e.g. opened as a file)
    const rr = (v, n) => (v >>> n) | (v << (32 - n)), K = [], H = [];
    for (let c = 2, p = 0; p < 64; c++) {
      let prime = true; for (let d = 2; d * d <= c; d++) if (c % d === 0) { prime = false; break; }
      if (prime) { if (p < 8) H[p] = (Math.pow(c, 1 / 2) * 4294967296) | 0; K[p++] = (Math.pow(c, 1 / 3) * 4294967296) | 0; }
    }
    const bytes = unescape(encodeURIComponent(text)), n = bytes.length;
    const words = new Array(((n + 8) >> 6 << 4) + 16).fill(0);
    for (let i = 0; i < n; i++) words[i >> 2] |= bytes.charCodeAt(i) << ((3 - i % 4) * 8);
    words[n >> 2] |= 0x80 << ((3 - n % 4) * 8);
    words[words.length - 1] = n * 8;
    for (let j = 0; j < words.length; j += 16) {
      const w = words.slice(j, j + 16), old = H.slice(0);
      for (let i = 0; i < 64; i++) {
        if (i >= 16) { const a15 = w[i - 15], a2 = w[i - 2]; w[i] = (w[i - 16] + (rr(a15, 7) ^ rr(a15, 18) ^ (a15 >>> 3)) + w[i - 7] + (rr(a2, 17) ^ rr(a2, 19) ^ (a2 >>> 10))) | 0; }
        const a = H[0], e = H[4];
        const t1 = H[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & H[5]) ^ (~e & H[6])) + K[i] + w[i];
        const t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & H[1]) ^ (a & H[2]) ^ (H[1] & H[2]));
        H.unshift((t1 + t2) | 0); H[4] = (H[4] + t1) | 0; H.pop();
      }
      for (let i = 0; i < 8; i++) H[i] = (H[i] + old[i]) | 0;
    }
    return H.map(h => ('00000000' + (h >>> 0).toString(16)).slice(-8)).join('');
  }
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  async function hashWith(algo, salt, pw) {
    if (algo === 'sha256') return sha256(salt + pw);
    if (!(window.crypto && crypto.subtle)) throw new Error('This browser cannot check passwords here. Open the site through its https:// address.');
    const enc = new TextEncoder(), key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 150000 }, key, 256));
  }
  async function setPassword(user, pw) {
    const canPbkdf2 = !!(window.crypto && crypto.subtle);
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)).buffer), algo = canPbkdf2 ? 'pbkdf2' : 'sha256';
    const hash = await hashWith(algo, salt, pw);
    Object.assign(user, { algo, salt, hash });
  }

  /* ---------- users and sessions ----------
     roles: customer, staff, admin. Everything is checked in the browser only,
     so this keeps honest people in the right place but is not real security. */
  const isStaff = u => !!u && (u.role === 'staff' || u.role === 'admin');
  const normLogin = v => String(v || '').trim().toLowerCase();
  const userByLogin = login => load().users.find(u => normLogin(u.login) === normLogin(login)) || null;
  function user(id) { return load().users.find(u => u.id === id) || null; }

  function currentUser() {
    let id = null;
    try { id = sessionStorage.getItem(SESSION) || localStorage.getItem(SESSION); } catch (e) { /* ignore */ }
    const u = id && user(id);
    return u && u.active !== false ? u : null;
  }
  function startSession(u) { // staff are signed out when the tab closes, customers stay signed in
    refresh(); logout();
    try { (isStaff(u) ? sessionStorage : localStorage).setItem(SESSION, u.id); } catch (e) { /* ignore */ }
    const live = user(u.id); if (live) live.lastLogin = Date.now(); // the data may have been reloaded meanwhile
    persist();
  }
  function logout() { try { sessionStorage.removeItem(SESSION); localStorage.removeItem(SESSION); } catch (e) { /* ignore */ } }

  /* side: 'customer' or 'staff' – which login form was used. Returns { user } or { error } */
  async function login(loginId, pw, side) {
    const u = userByLogin(loginId);
    const wrong = { error: side === 'staff' ? 'Wrong username or password.' : 'Wrong email or password.' };
    if (!u || !u.hash) return wrong;
    try { if (await hashWith(u.algo, u.salt, pw) !== u.hash) return wrong; } catch (e) { return { error: e.message }; }
    if (u.active === false) return { error: 'This account has been turned off. Please contact the restaurant.' };
    if (side === 'staff' && !isStaff(u)) return { error: 'That is a customer account. Use the customer login instead.' };
    if (side === 'customer' && isStaff(u)) return { error: 'That is a staff account. Use the staff login instead.' };
    startSession(u);
    return { user: u };
  }

  /* create an account; f = { role, name, login, phone, password, allergies } */
  async function addUser(f) {
    const name = String(f.name || '').trim(), loginId = String(f.login || '').trim(), role = f.role || 'customer';
    if (name.length < 2) return { error: 'Please enter a name.' };
    if (role === 'customer' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginId)) return { error: 'Please enter a valid email address.' };
    if (role !== 'customer' && !/^[A-Za-z0-9._@-]{3,}$/.test(loginId)) return { error: 'Username needs at least 3 letters or numbers, without spaces.' };
    if (userByLogin(loginId)) return { error: role === 'customer' ? 'There is already an account with this email.' : 'That username is taken.' };
    if (String(f.password || '').length < 6) return { error: 'Password must be at least 6 characters.' };
    const u = { id: 'u-' + uid('').toLowerCase() + Date.now().toString(36), role, name, login: loginId, phone: String(f.phone || '').trim(), active: true, allergies: f.allergies || [], createdAt: Date.now() };
    try { await setPassword(u, f.password); } catch (e) { return { error: e.message }; }
    refresh();
    if (userByLogin(loginId)) return { error: 'That login was just taken.' };
    load().users.push(u); persist();
    return { user: u };
  }

  /* ---------- allergens ---------- */
  const allergenNames = keys => (keys || []).map(k => ALLERGENS[k]).filter(Boolean);
  /* allergens in a dish or set. known = false when the kitchen has not filled them in yet */
  function allergensOf(kind, id) {
    const list = kind === 'set' ? ((set(id) || {}).items || []).map(item) : [item(id)];
    const keys = new Set(); let known = true;
    list.filter(Boolean).forEach(i => { if (Array.isArray(i.allergens)) i.allergens.forEach(k => keys.add(k)); else known = false; });
    return { keys: Object.keys(ALLERGENS).filter(k => keys.has(k)), known };
  }

  /* ---------- cancelling and refunds ---------- */
  const isPaid = r => r.paid != null ? !!r.paid : !/restaurant/i.test(r.payment || 'restaurant'); // online payments (demo)
  const diningTime = r => new Date(r.date + 'T' + r.time).getTime();
  function cancelInfo(r, now) {
    now = now || Date.now();
    const days = Number(load().settings.refundDays) || 0, deadline = (r.createdAt || 0) + days * DAY;
    const open = (r.status === 'pending' || r.status === 'confirmed') && now < diningTime(r);
    const inWindow = now <= deadline;
    return { days, deadline, inWindow, canCancel: open, paid: isPaid(r), refund: open && isPaid(r) && inWindow ? Number(r.total) || 0 : 0 };
  }
  /* by: 'customer' follows the refund window; 'staff' (the restaurant cancels) always refunds what was paid */
  function cancelBooking(id, by) {
    refresh();
    const r = load().reservations.find(x => x.id === id);
    if (!r || r.status === 'cancelled') return null;
    const info = cancelInfo(r);
    if (by === 'customer' && !info.canCancel) return null;
    const amount = by === 'staff' ? (isPaid(r) ? Number(r.total) || 0 : 0) : info.refund;
    Object.assign(r, { status: 'cancelled', cancelledAt: Date.now(), cancelledBy: by, refund: { amount, status: amount > 0 ? 'due' : 'none' } });
    persist();
    return r;
  }

  function persist() {
    write();
    listeners.forEach(fn => { try { fn(cache, 'local'); } catch (e) { console.error(e); } });
  }

  function save(data) { cache = data || cache; persist(); }

  /* back to the demo menu, floors, sets, settings and bookings; user accounts are kept */
  function reset() { const users = load().users; cache = defaults(); cache.users = users; persist(); return cache; }

  const listeners = [];
  function onChange(fn) { listeners.push(fn); }

  // other tab (e.g. admin) changed the data -> reload
  window.addEventListener('storage', e => { if (e.key === KEY) refresh(); });
  /* A page that was asleep, or came back with the browser's Back button, never got that message.
     Without catching up it would show an old list, and its next save would wipe newer bookings. */
  window.addEventListener('pageshow', refresh);
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

  /* take in what another page saved; returns true if there was anything new */
  function refresh() {
    let raw = null, fresh = null;
    try { raw = localStorage.getItem(KEY); if (!cache || !raw || raw === seen) return false; fresh = JSON.parse(raw); } catch (e) { return false; }
    if (!fresh || !fresh.tables || !fresh.menu) return false;
    seen = raw; upgrade(fresh); merge(cache, fresh);
    listeners.forEach(fn => { try { fn(cache, 'remote'); } catch (err) { console.error(err); } });
    return true;
  }
  /* copy b into a but keep a's objects (matched by id), so a form that is open keeps editing the live record */
  function merge(a, b) {
    Object.keys(a).forEach(k => { if (!(k in b)) delete a[k]; });
    Object.keys(b).forEach(k => {
      const old = a[k], now = b[k];
      if (Array.isArray(old) && Array.isArray(now) && now.concat(old).every(x => x && typeof x === 'object' && x.id)) {
        const byId = new Map(old.map(x => [x.id, x]));
        old.splice(0, old.length, ...now.map(x => { const o = byId.get(x.id); return o ? merge(o, x) : x; }));
      } else if (old && now && typeof old === 'object' && typeof now === 'object' && !Array.isArray(old) && !Array.isArray(now)) merge(old, now);
      else a[k] = now;
    });
    return a;
  }

  /* ---------- helpers ---------- */
  function toMin(t) { const p = String(t).split(':'); return (+p[0]) * 60 + (+p[1] || 0); }

  /* ---------- opening hours ---------- */
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const isOpenOn = date => (load().settings.openDays || []).includes(new Date(date + 'T00:00').getDay());
  /* the opening times on a weekday (0 = Sunday), earliest first. Friday has two: a morning and an evening */
  function sessions(day) {
    const s = load().settings, m = s.morning || {};
    if (!(s.openDays || []).includes(day)) return [];
    const list = [{ openTime: s.openTime, closeTime: s.closeTime, timeSlots: s.timeSlots || [] }];
    if ((m.days || []).includes(day)) list.unshift({ openTime: m.openTime, closeTime: m.closeTime, timeSlots: m.timeSlots || [] });
    return list;
  }
  const slotsOn = date => [...new Set(sessions(new Date(date + 'T00:00').getDay()).flatMap(x => x.timeSlots))];
  const span = x => `${clock(x.openTime)} to ${clock(x.closeTime)}`;
  /* the first open day on or after a date (yyyy-mm-dd) */
  function nextOpenDay(date) {
    const from = new Date(date + 'T00:00').getTime();
    for (let i = 0; i < 7; i++) { const d = today(i, from); if (isOpenOn(d)) return d; }
    return date;
  }
  function clock(t) { const m = toMin(t), h = Math.floor(m / 60); return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h % 24 < 12 ? ' AM' : ' PM'); }
  /* "Tuesday to Sunday", "Friday and Saturday", "Every day" */
  /* 2026-12-29 -> Tue, 29 Dec 2026 */
  function fmtDate(d) { try { return new Date(d + 'T00:00').toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d; } }
  function daysText(days) {
    const open = [1, 2, 3, 4, 5, 6, 0].map(d => (days || []).includes(d) ? d : null), runs = [];
    open.forEach((d, i) => { if (d == null) return; if (i && open[i - 1] != null) runs[runs.length - 1].push(d); else runs.push([d]); });
    if (runs.length === 1 && runs[0].length === 7) return 'Every day';
    return runs.map(r => r.length > 2 ? DAYS[r[0]] + ' to ' + DAYS[r[r.length - 1]] : r.map(d => DAYS[d]).join(' and ')).join(', ') || 'Closed';
  }
  function hoursText() {
    const s = load().settings, m = s.morning || {}, early = (m.days || []).filter(d => (s.openDays || []).includes(d));
    return `${daysText(s.openDays)}, ${span(s)}` + (early.length ? `. ${daysText(early)} also ${span(m)}` : '');
  }

  /* a table is taken if another active booking on that date is within 2 hours */
  function bookingFor(tableId, date, time, ignoreId) {
    const d = load();
    return d.reservations.find(r =>
      r.tableId === tableId && r.date === date && r.id !== ignoreId &&
      r.status !== 'cancelled' && r.status !== 'completed' &&
      Math.abs(toMin(r.time) - toMin(time)) < 120
    ) || null;
  }

  function item(id) { return load().menu.find(m => m.id === id) || null; }
  function set(id) { return load().sets.find(s => s.id === id) || null; }
  function floor(id) { return load().floors.find(f => f.id === id) || null; }
  function table(id) { return load().tables.find(t => t.id === id) || null; }

  function money(n) { return 'RM ' + (Number(n) || 0).toFixed(2); }

  function uid(prefix) {
    const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 5; i++) s += c[Math.floor(Math.random() * c.length)];
    return (prefix || '') + s;
  }

  function totals(subtotal) {
    const s = load().settings;
    const service = subtotal * (Number(s.serviceCharge) || 0) / 100;
    const tax = (subtotal + service) * (Number(s.sst) || 0) / 100;
    return { subtotal, service, tax, total: Math.round((subtotal + service + tax) * 100) / 100 };
  }

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  window.AMStore = { COURSES, DAYS, isOpenOn, nextOpenDay, clock, sessions, slotsOn, span, daysText, hoursText, fmtDate, load, save, reset, refresh, onChange, bookingFor, item, set, table, money, uid, totals, today, esc, toMin, floor,
    ALLERGENS, allergenNames, allergensOf, cancelInfo, cancelBooking, isPaid, diningTime,
    user, currentUser, login, logout, addUser, setPassword, checkPassword: async (u, pw) => await hashWith(u.algo, u.salt, pw) === u.hash, isStaff, userByLogin, _sha256: sha256 };
})();
