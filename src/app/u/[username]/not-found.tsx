import { Notice } from "@/components/Notice";

export default function UserNotFound() {
  return (
    <Notice title="No such GitHub user">
      <p>Check the spelling. Usernames contain only letters, numbers and single hyphens.</p>
    </Notice>
  );
}
