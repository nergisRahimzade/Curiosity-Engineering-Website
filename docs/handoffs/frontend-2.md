# Handoff — Frontend 2: Smaller photos

**Branch:** `frontend-2-smaller-photos` (from `main` @ `4fabae0`)
**Plan task:** "Shrink photos before upload and change the limit to 4 MB" (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** Done (what's left: a real iPhone and Android photo, in Frontend 8)

## What's done

- `src/lib/shrink-photo.js` (new, browser only): `shrinkPhoto(file)` draws the photo on a canvas at most 1600 px wide (and 4000 px tall, which phones need). It saves it as WebP, or as JPEG in browsers that can't write WebP, lowering the quality step by step until it's about 300 KB.
  - If the browser can't open the file, it throws `PhotoReadError`. `UNREADABLE_PHOTO_TEXT` is the one message both uploaders show for that, and it explains HEIC.
  - A small photo that re-drawing would only make bigger is sent unchanged.
  - Re-drawing drops the photo's EXIF details, such as the GPS location.
- `src/components/ImageUpload.js`: a picked photo is shrunk first ("Preparing photo…"). The preview shows the smaller copy with "(made smaller from 12.3 MB)", and that copy is uploaded. A newer pick replaces a shrink that's still running. Empty files, non-images, SVG and files over 40 MB get their own messages. The hint text explains the 4 MB limit.
- `src/components/officer/expenses/ReceiptUpload.js`: receipt photos are shrunk when **Upload receipt** is pressed. PDFs can't be shrunk, so they keep the 4 MB limit, with a message that says so.
- `docs/officer-guide.md`: the activity photo and receipt steps describe the shrinking, the 4 MB PDF limit and the HEIC fix.
- The "4 MB" limit text was already right in all three files, from Backend 2.

## Setup

Nothing new: no packages, env variables or migrations.

## Decisions to check with the team

- **Receipt photos are shrunk too.** The plan names `ImageUpload.js` for shrinking, but says "PDFs can't be shrunk", which suggests receipt photos are. Without it, a normal phone photo of a receipt is refused. 1600 px wide keeps a printed receipt readable.
- The file picker still offers JPEG, PNG and WebP only. With those types, iPhones hand over a JPEG copy of a HEIC photo, so most iPhone users never see the HEIC message.
- Images the browser can open but the server doesn't take (GIF, AVIF, and HEIC in Safari) now work, because they're saved as WebP or JPEG first.

## Things the next person should know

- The server checks the uploaded bytes exactly as before. This only makes the file smaller before it's sent.
- The test photos were random noise, which barely compresses, so they ended up at about 420 KB. Real photos land closer to 300 KB.
- An iPhone setting can still produce HEIC files on a computer (for example, photos copied over by cable). Chrome and Edge can't open them; the message explains what to do.

## Verification

- `npm run lint`: passes
- `npm run build`: passes
- Headless Chrome, local dev server. The style-guide uploader uses a fake send, and the receipt test replaced `fetch` for its one call, so nothing reached Supabase Storage:
  - A 4000×3000, 12.3 MB JPEG became `IMG_2041.webp`, 1600×1200, 422 KB. The caption said "made smaller from 12.3 MB". The server's byte check accepts the result as WebP. Upload photo → "Photo uploaded."
  - A HEIC file (`image/heic`) showed the HEIC message. An SVG showed "This file isn't a photo… (SVG drawings can't be uploaded)."
  - A 200×150 PNG (47 KB) became a 22 KB WebP.
  - A 1200×9000 screenshot became 533×4000, 473 KB.
  - Receipt: a 12.3 MB photo gave no error when picked. Upload showed "Preparing photo…", then "Receipt uploaded.", and sent `receipt.webp` (434 KB).
  - A 5 MB PDF: "PDF receipts must be at most 4 MB. PDFs can't be made smaller here."
  - No console errors or exceptions.
- Not checked: real phone photos, Safari, or a real upload to storage (Frontend 6 and 8 test those on the preview and live sites).

## Next up

Frontend 3: the "Add a member to a project" form on `/officer/members`.
