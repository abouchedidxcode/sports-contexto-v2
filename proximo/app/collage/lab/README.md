One folder per stream: `app/collage/lab/<stream>/page.tsx`. Start each page with
`if (process.env.NODE_ENV === "production") notFound();` so labs never ship.
