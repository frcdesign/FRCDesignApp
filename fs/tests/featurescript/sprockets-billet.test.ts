import { isRev35Billet, testSprocketKinds } from "./sprocket-kinds.ts";

testSprocketKinds(["billet"], (part) => !isRev35Billet(part));
