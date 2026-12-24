# KadaDispatch brand

**The idea:** a parcel is not delivered until the customer says the code. Pages look like the checked, woven bag goods travel in, with white labels stuck on it.

## Logo
A K made of two bag straps, blue and red, darker where they cross. Drawn in `components/brand/Logo.tsx` and `app/icon.svg`; change both together. Keep it on white or a pale background.

## Colour
Set once in `app/globals.css`. Use the Tailwind names, not raw colours.

| Name | Colour | Use |
|---|---|---|
| `foreground` | Ink `#0D1444` | Text |
| `primary` | Bag blue `#2036B6` | Buttons, links, the code, the route line |
| `brand-red` | Bag red `#E61E34` | The check, the logo, drop-off points, step numbers |
| `secondary` | Pale blue | Page background behind signed-in screens |
| `cash`, `cash-soft` | Yellow | Money at the door, and things waiting |
| `success` | Green | Delivered, approved, received. Nothing else |
| `destructive`, `problem` | Red | Errors, disputes, failed deliveries |

## Type
One family, Archivo. Its width does the work: headings, prices and codes use the `display` class (wide and heavy), and everything else is normal width. Sentence case everywhere.

## The check
Use `weave` behind a white label on public pages. Signed-in pages get only the thin `weave-strip` at the top. Never put text straight on the check.

## Words
- Say what happens: "Post delivery", "Accept job", "Say the code".
- Name people as they are: seller, driver, recipient. On public pages, "your customer".
- Claim only what the app does. No insurance, customer counts, speed promises or payments.
