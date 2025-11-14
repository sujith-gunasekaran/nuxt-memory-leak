#!/bin/bash

echo "🔄 Reverting to Nuxt file-based routing..."
echo ""

# Replace router-link with NuxtLink in all Vue files
echo "Step 1: Replacing router-link with NuxtLink in all pages..."
find pages -name "*.vue" -type f -exec sed -i '' 's/<router-link/<NuxtLink/g' {} +
find pages -name "*.vue" -type f -exec sed -i '' 's/<\/router-link>/<\/NuxtLink>/g' {} +

echo "✅ Replaced router-link with NuxtLink in all pages"
echo ""

# Instructions for manual steps
echo "⚠️  MANUAL STEPS REQUIRED:"
echo ""
echo "Step 2: Edit nuxt.config.ts"
echo "  - Comment out or remove the 'hooks' section (lines ~18-27)"
echo "  - Comment out or remove: import { routes } from './config/routes'"
echo ""
echo "Step 3: Restart Nuxt dev server"
echo "  - Press Ctrl+C to stop current dev server"
echo "  - Run: npm run dev"
echo ""
echo "Step 4: Optional - Delete config/routes.ts if not needed"
echo "  - Run: rm config/routes.ts"
echo ""
echo "📖 See ROUTING_CHANGES.md for detailed instructions"
echo ""
echo "✨ Done! Complete manual steps and restart dev server."

