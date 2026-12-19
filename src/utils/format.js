export function formatINR(amount, decimals = 2) {
  const num = Number(amount || 0);
  return (
    '₹' +
    num.toLocaleString('en-IN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  );
}

export function formatINRCompact(amount) {
  const num = Number(amount || 0);
  if (Number.isInteger(num) && num === 0) return '₹0';
  return formatINR(num, 2);
}

export function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}
