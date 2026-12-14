// Bottom bar with the Privacy link.
// It's a <button> because it will open a popup (built later), not go to a new page.
export default function AppFooter() {
  return (
    <footer className="flex justify-center py-6">
      <button
        type="button"
        className="rounded-sm text-base text-secondary hover:text-primary hover:underline"
      >
        Privacy
      </button>
    </footer>
  );
}
