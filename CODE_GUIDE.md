# EventSphere: code ko samajhne ki guide

Yeh guide project ko parhne aur doosron ko explain karne ke liye hai. Pehle
frontend aur backend ka data flow samjhein, phir neeche diye gaye files khol kar
har function ko uske naam aur inputs ke saath parhein.

## Project ka seedha flow

1. User browser mein button click karta hai ya form submit karta hai.
2. React ka page function user ki input leta hai.
3. Frontend ka service API ko request bhejta hai.
4. Express route request ko authentication aur validation se guzarta hai.
5. Controller ya service business rules check karta hai aur MongoDB model se
   data read ya update karta hai.
6. API response wapas frontend par aata hai aur React screen update karta hai.

## Folders ka matlab

| Folder | Is mein kya hai? |
| --- | --- |
| `eventsphere-frontend/src/pages` | Website aur dashboard ke screens. |
| `eventsphere-frontend/src/components` | Dobara use hone wale UI components. |
| `eventsphere-frontend/src/layouts` | Public aur dashboard page layouts. |
| `eventsphere-frontend/src/services` | Backend API se baat karne wale functions. |
| `eventsphere-frontend/src/stores` | User aur UI ki shared state. |
| `eventsphere-frontend/src/styles` | Page aur component styling. |
| `eventsphere-backend/src/routes` | Har API URL ko uske handler se jorta hai. |
| `eventsphere-backend/src/middleware` | Authentication, authorization aur error handling. |
| `eventsphere-backend/src/controllers` | Request ka kaam aur response. |
| `eventsphere-backend/src/services` | Dobara use hone wali business logic. |
| `eventsphere-backend/src/models` | MongoDB collections ke schemas. |
| `eventsphere-backend/tests` | Backend ke automated tests. |
| `eventsphere-frontend/e2e` | Browser ke automated tests. |

## Kahan se shuru karein?

- Frontend routes dekhne ke liye `eventsphere-frontend/src/App.jsx` parhein.
- Backend start hone ka flow `eventsphere-backend/src/server.js` se shuru hota
  hai; Express middleware aur routes `eventsphere-backend/src/app.js` mein hain.
- API connection ki configuration frontend ki `src/config/env.js` aur
  `src/api/axiosClient.js` mein hai.
- Backend environment aur database connection `src/config/env.js` aur
  `src/config/database.js` mein hain.

## Login ko step by step kaise samjhayen?

1. `eventsphere-frontend/src/pages/auth/LiveAuthPages.jsx` ka `LoginPage` email
   aur password form se leta hai.
2. `src/services/authService.js` login request backend ko bhejta hai.
3. `eventsphere-backend/src/routes/authRoutes.js` request ko login handler tak
   pohanchata hai; `src/controllers/authController.js` response banata hai.
4. `src/services/authService.js` ka `loginUser` database mein user dhoondta hai,
   password verify karta hai aur lock ki state check karta hai.
5. Sahi credentials par session banta hai aur response mein authentication
   cookies set hoti hain. Password plaintext mein response nahi hota.

## Event, exhibitor aur products ka flow

1. Admin expo banata hai; uska model `eventsphere-backend/src/models/Expo.js` hai.
2. Exhibitor application deta hai; admin usay review karta hai. Workflow
   `src/routes/workflowRoutes.js` aur `src/controllers/workflowController.js`
   mein hai.
3. Public event directory `src/controllers/eventCatalogueController.js` se us
   event ki approved applications dhoondti hai.
4. Event ke products ke liye approved exhibitor, uska allocated booth aur
   published product check kiya jata hai.
5. Frontend ke `EventDetailPage.jsx`, `ExhibitorsPage.jsx` aur
   `ExhibitorProfilePage.jsx` event ka context links ke through saath rakhte hain.

## Search aur pagination ka flow

`eventsphere-frontend/src/pages/dashboard/LiveResourcePage.jsx` search aur status
state rakhta hai. `resourceService.js` yeh values API ko bhejta hai. Backend
ka `crudFactory.js` permissions ke scope ke andar search, status aur pagination
apply karta hai. `resourceSearch.js` har supported resource ke search fields
aur special characters ko handle karta hai. Exhibitor ke apne booths ka
separate handler `workflowController.js` mein hai.

Example: `page=2&limit=100` ka matlab doosre page ke liye pehle 100 matching
records skip karna hai. Search aur status pehle lagte hain, phir page select
hota hai. Is se doosre pages ke matching records bhi search mein mil sakte hain.

## Code parhne ke kaam ke alfaz

- `import`: kisi doosri file se function, component ya model lena.
- `export`: kisi value ko doosri files ke liye available karna.
- `async` / `await`: asynchronous kaam, jaise database ya API ka jawab, ka
  intezar karna.
- `req` / `res`: backend mein incoming request aur outgoing response.
- `useState`: React component ki badalne wali value.
- `useQuery`: server ka data lana aur uski loading/error state sambhalna.
- `map`: list ke har item se nayi list banana; React mein aksar UI banata hai.
- `filter`: shart poori karne wale items rakhna.

## Ek chhoti function ko line by line parhna

`eventsphere-backend/src/utils/resourceSearch.js` mein `escapedSearch` function
ko khol kar is tarah samjhayen:

1. `export function escapedSearch(value)` function ko define karta hai. `value`
   woh text hai jo user ne search box mein likha.
2. `typeof value !== 'string'` check karta hai ke input text hai ya nahi. Text
   na ho to function khaali string return karta hai.
3. `trim()` shuru aur aakhir ke extra spaces hatata hai. `slice(0, 100)` search
   ko 100 characters tak mehdood karta hai.
4. `Array.from(..., ...)` har character ko alag check karta hai.
5. Agar character search pattern ka special character ho, to uske aage
   backslash lagta hai, taake use normal text samjha jaye.
6. `join('')` characters ko wapas ek string bana kar return karta hai.

Is function se upar wali `searchFields` list har resource ke searchable fields
batati hai. Neeche `resourceSearch` un fields ke liye database search conditions
banata hai. Is file ko parhne ke baad `crudFactory.js` ka `list` function
parhein: wahan yeh conditions user ke allowed data aur pagination se milti hain.

## Run aur verify

Terminal 1, backend:

```powershell
cd eventsphere-backend
npm install
npm run dev
```

Terminal 2, frontend:

```powershell
cd eventsphere-frontend
npm install
npm run dev
```

Backend environment variables aur MongoDB access sahi hone par `/ready` database
connection ki state batata hai. `.env` files, passwords aur connection strings
ko Git ya screenshots mein share na karein.

Formatting dono folders ke liye frontend directory se chal sakti hai:

```powershell
npm run format:check
npm run format
```

Backend tests ke liye backend directory mein `npm test` aur frontend build ke
liye frontend directory mein `npm run build` chalayein. Browser test instructions
aur environment ki zarooriyat `eventsphere-frontend/package.json` mein hain.
