export const STUDIO_CONFIG = {
  links: {
    github: "https://github.com/NassimFarhat/AtomCraft-UI",
    npm: "https://www.npmjs.com/package/@atomscraft/react",
  },
  defaultTemplateId: "dashboard",
  exportFormats: [
    { id: "tsx", label: "TypeScript", extension: "tsx" },
    { id: "jsx", label: "JavaScript", extension: "jsx" },
  ],
} as const;

export type StudioExportFormat = (typeof STUDIO_CONFIG.exportFormats)[number]["id"];
