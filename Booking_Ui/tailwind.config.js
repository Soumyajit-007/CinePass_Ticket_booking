/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: { extend: { colors: { ink: '#20201e', paper: '#f7f6f2', accent: '#bd4533', muted: '#74736e', line: '#e5e3dc' }, boxShadow: { soft: '0 16px 50px rgba(32,32,30,.07)' } } },
  plugins: []
};
