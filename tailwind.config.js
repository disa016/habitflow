const c = (n) => `rgb(var(--${n}) / <alpha-value>)`;
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: { bg: c('bg'), card: c('card'), elev: c('elev'), line: c('line'), fg: c('fg'), muted: c('muted'), accent: c('accent'), onaccent: c('onaccent'), danger: c('danger') },
    keyframes: { rise: { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'none' } }, pop: { '50%': { transform: 'scale(1.25)' } } },
    animation: { rise: 'rise .35s ease both', pop: 'pop .3s ease' },
  } },
};
