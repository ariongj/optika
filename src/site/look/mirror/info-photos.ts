// The photos of the pages of information, by their address (/faqe/…). `eye`: the point that matters in the photo, `at`: where
// it goes in the opening. Read by the page (Info.tsx) and, line by line, by its static first screen (scripts/openings/mirror.mjs).
// The privacy notice has a picture of its own of 96 x 64 dots: two people nobody can recognise.
export interface InfoPhoto {
  src: string;
  ratio: number;
  eye: [number, number];
  at: [number, number];
  atPhone: [number, number];
  zoom: number;
  zoomPhone: number;
}
export const INFO_PHOTOS: Record<string, InfoPhoto | undefined> = {
  'receta-dhe-pd': { src: '/images/lookbook/craft.webp', ratio: 1.5, eye: [0.52, 0.37], at: [0.68, 0.42], atPhone: [0.52, 0.36], zoom: 1.05, zoomPhone: 1 },
  'dergesa-dhe-pagesa': { src: '/images/misc/contact.webp', ratio: 1.5, eye: [0.465, 0.41], at: [0.66, 0.4], atPhone: [0.5, 0.36], zoom: 1.15, zoomPhone: 1 },
  'kthimet-dhe-garancia': { src: '/images/s/riparime.webp', ratio: 1.5, eye: [0.585, 0.45], at: [0.68, 0.42], atPhone: [0.52, 0.36], zoom: 1.05, zoomPhone: 1 },
  'kujdes-plus': { src: '/images/s/pershtatja.webp', ratio: 1.5, eye: [0.6, 0.43], at: [0.68, 0.4], atPhone: [0.5, 0.36], zoom: 1.1, zoomPhone: 1 },
  'kushtet-e-perdorimit': { src: '/images/lookbook/generations-craft.webp', ratio: 0.8, eye: [0.53, 0.53], at: [0.7, 0.42], atPhone: [0.52, 0.36], zoom: 1.2, zoomPhone: 1 },
  'privatesia': { src: 'data:image/webp;base64,UklGRpoEAABXRUJQVlA4WAoAAAAwAAAAXwAAPwAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZBTFBIOwAAAAFHoBBAAMTfudGIiPgdBgphW7FSaFJIYCeD/RjEEEMGuV+AnYj+T0AXfF7A0xW+TeDrv8oVvl/Asws+AFZQOCBoAgAAUBMAnQEqYABAAD5ZJIxFo6Ihn0yEADgFhLKAXyA/xe4vG6OI+nO2V6yDlTKz1ZygB5mZVYbncEfF5TrI08VZjJCImhkJvLZGjHghcNz06ztUT7VNPkwFGaOMbE7OK02Mffkag+SS6Xvk0mdsmIyEVrBmalDpgOkYYlEryCixFwI/38PjSJ0xLczsq7wd7zYyyTZ2bhQNLQqToUK8HGiadXa52AD+m9I32JqvbumXVZKA5Ycn96NRKQThzaniCUg+xUY8kRxrnqezpzTq6GlIXmCBMFxxdWCX3tSgpiwPW2mGD0lW28ZKNtg3g1H7/PIwmpMAWp6kZSYnIWIyVYU7JyflZuGy5J5gRRKJZf9kxKUt1dDO2kSL47y5oO0ZOEoLCWRNLHPQJxPUd5D2fPhAgGWyq+SRoWzQlySjnEov9QN2SeYFZWxg3lBZiJYodEbDVQrB6eiwdmuuKegXeOx7gKBpV2mQwZgVqRB0vLsE0XiVTklwjPGWya+slLc6uTjnn+G8u+x0WqoGzOXbG1ss81rRRemb7C+AQmXj6K5e+YyGf6e+R5EjpLrDjfgr6EgnSjrf1fouelUiYWhUAy4BeUnGSRhwYXicUAW7WMw8JBvQjtifdTwYtQGAeODP3Cr6qIWhJEFnxaG4z/KOVTcLd98oG1xKdnt8cLfkIgPjp9HDCL2JIEZ0+uZ2tV6GcRZJDeMrOAipAHIUJzumnpkDcraBSk8GCVjuf/0JXcltTXY3FehFPXPL7BiiCZzJPvSDWhxWpuzy+jX2k58DbzVy/db7Ug8zl1c6bJIsJgTSAckTSpCnsAAAAA==', ratio: 1.5, eye: [0.55, 0.22], at: [0.68, 0.36], atPhone: [0.52, 0.34], zoom: 1.05, zoomPhone: 1 },
};
