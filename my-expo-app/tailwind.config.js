/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all files that contain Nativewind classes.
  content: [
    "./App.tsx",
    "./components/**/*.{js,jsx,ts,tsx}",
    "./screens/**/*.{js,jsx,ts,tsx}",
    "./contexts/**/*.{js,jsx,ts,tsx}",
    "./navigation/**/*.{js,jsx,ts,tsx}"
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // Play School palette (reference: navy / amber / off-white)
        primary: '#1E3A8A',
        'primary-dark': '#152C68',
        accent: '#FBBF24',
        background: '#FAFAF8',
        'surface-soft': '#FEF3C7',

        // Legacy token names kept so existing classes keep working
        cream: '#FAFAF8',
        'brand-yellow': '#FBBF24',
        'brand-gold': '#1E3A8A',
        'brand-gold-soft': '#FAFAF8',
        'gold-soft': '#FEF3C7',
        'sun-yellow': '#FBBF24',
        'peach-light': '#FEF3C7',
        'peach': '#152C68',
      },
      fontFamily: {
        // Poppins only — expo-google-fonts
        sans: ['Poppins_400Regular'],
        heading: ['Poppins_700Bold'],
        'heading-regular': ['Poppins_400Regular'],
        'heading-semibold': ['Poppins_600SemiBold'],
        'heading-black': ['Poppins_700Bold'],
        body: ['Poppins_400Regular'],
        'body-medium': ['Poppins_500Medium'],
        'body-semibold': ['Poppins_600SemiBold'],
        'body-bold': ['Poppins_700Bold'],
        ui: ['Poppins_600SemiBold'],
        'ui-regular': ['Poppins_400Regular'],
        'ui-medium': ['Poppins_500Medium'],
        'ui-bold': ['Poppins_700Bold'],
        'ui-extrabold': ['Poppins_700Bold'],
      },
    },
  },
  plugins: [],
}