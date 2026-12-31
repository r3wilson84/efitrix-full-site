export const fuelBrands = ['Fuel Factory', 'VP'];
export const shopDate = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York' }).format(new Date());

export function singleAddress(value) {
  return typeof value === 'string' && value.length <= 254 &&
    /^[A-Za-z0-9_+%'-]+(?:\.[A-Za-z0-9_+%'-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(value);
}

function line(value, max) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max &&
    !/[\x00-\x1f\x7f\u2028\u2029]/.test(value);
}

export function fuelError(input, today = shopDate()) {
  if (!input || !fuelBrands.includes(input.brand) || !line(input.blend, 60)) return 'Choose a fuel or enter its name.';
  if (!line(input.name, 70)) return 'Enter your name.';
  if (!singleAddress(input.email)) return 'Enter one valid email address.';
  if (!Number.isInteger(input.qty) || input.qty < 1 || input.qty > 9999 ||
      !['gallons', 'pails', 'drums'].includes(input.unit)) return 'Enter a quantity and unit.';
  if (input.date !== '') {
    if (typeof input.date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(input.date) || input.date < today ||
        !Number.isFinite(Date.parse(input.date)) || new Date(input.date).toISOString().slice(0,10) !== input.date)
      return 'Choose today or a future date, or leave the date blank.';
  }
  return '';
}

export function fuelSummary({brand, blend, name, email, qty, unit, date}) {
  return [brand + ' ' + blend, 'Quantity: ' + qty + ' ' + (qty === 1 ? unit.slice(0, -1) : unit),
    'Needed by: ' + (date || 'Next available'), '', 'Name: ' + name, 'Email: ' + email].join('\n');
}
