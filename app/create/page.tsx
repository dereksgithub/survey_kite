import { CreatorExperience } from "@/components/creator-experience";
import { getDemoDefaults } from "@/lib/core/config";

export default function CreatePage() {
  const demoDefaults = getDemoDefaults();

  return (
    <CreatorExperience
      defaults={{
        creatorProfileId: demoDefaults.creatorProfileId,
        currency: demoDefaults.currency,
        rail: demoDefaults.rail,
        language: demoDefaults.language,
        deadlineLocal: demoDefaults.deadlineLocal,
      }}
    />
  );
}
