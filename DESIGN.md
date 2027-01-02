# Grand Group storefront — design

## The visitor
A print-shop owner or sign maker in Syria, buying a wide-format printer, a
laser, or the parts and media that keep one running. The catalog today is 47
machines and spare parts, named by model code, photographed on white, with no
prices online.

What they doubt: is this a real importer with stock and support, or a page of
pictures? Is the machine they need here? How do they get a price?

What must convince them in five seconds: real machines, named the way their
plates name them, from a company that has been in the trade since 1996 — and
one obvious way to ask for a price.

## The concept
**The site is a working print shop: things on it are printed, trimmed and
filed like a catalog Grand would put through its own machines.**

It only fits Grand: the company sells the presses, the inks and the media this
language is made of.

## The signature
The hero's wide-format printer: a carriage shuttles on its rail and the
catalog's own product photographs feed out of it band by band, one job after
another. Everything else stays disciplined — flat navy, white paper, one red.

Supporting moves, all from the same trade and kept small:
- crop marks that close in on a photograph on hover or focus;
- photographs that print in from their top edge as they arrive;
- the CMYK control strip in a print's margin;
- model codes set in capitals, as on a machine's plate.

## Page story
| Section | The visitor's question |
| --- | --- |
| Hero + press | What is this, and is it real? (Their machines, printing.) |
| Three promises | Why buy here rather than elsewhere? |
| Category index | Do they carry my kind of machine or material? |
| Featured products | Show me the machines. |
| Reach map | Can they deliver to and support my city? |
| Closing call | How do I ask for a price? |
| Shop | Which model, within my kind? (Chapters by category.) |
| Category pages | What is inside each section? (Cards that open in place, with search.) |
| Product page | What is it, who makes it, how do I get a quote? |

## Rules this design keeps
- A category's tile is a photograph of a product it holds; without one, its
  first letter on a brand colour.
- Missing data is not shown as a fault. An unpriced product shows no price line
  on cards and "price on request" on its page — never "unavailable".
- Arabic first, logical properties throughout, no letter-spacing on Arabic;
  Latin model codes isolated with `<bdi>` so bidi cannot reorder them.
- Motion only where it explains: printing, trimming, routes being drawn. All of
  it stops under `prefers-reduced-motion`, and every page is complete without
  JavaScript.
