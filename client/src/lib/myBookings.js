const key = (token) => `bookings:${token}`;
const today = () => new Date().toLocaleDateString('sv-SE');

export function loadMine(token) {
  try {
    const list = JSON.parse(localStorage.getItem(key(token))) ?? [];
    return list.filter((item) => item.date >= today());
  } catch {
    return [];
  }
}

export function rememberMine(token, booking) {
  const list = [...loadMine(token), booking].sort((a, b) =>
    `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`),
  );
  try {
    localStorage.setItem(key(token), JSON.stringify(list));
  } catch {
    // Ignore storage errors (e.g. private browsing quota)
  }
  return list;
}
