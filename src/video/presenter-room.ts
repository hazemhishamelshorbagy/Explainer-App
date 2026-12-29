import { useContext } from "react";
import { PresenterContext, SceneContext, useStage } from "@/scene-kit/stage";
import { PRESENTER_ITEM, placePresenter } from "./presenter-place";

/**
 * Room to leave for the presenter. On a wide video they stand beside the look, on their own side.
 * On a tall one there is space above or below them, so nothing moves.
 */
export function usePresenterRoom() {
  const stage = useStage();
  const scene = useContext(SceneContext);
  const someone = useContext(PresenterContext);
  const person = someone && scene?.showPresenter ? placePresenter(stage, someone, scene.styles[PRESENTER_ITEM]) : null;
  const isOnLeft = person !== null && person.left + person.width / 2 < stage.width / 2;
  const beside = person ? person.width + 40 * stage.unit : 0;
  const room = stage.isWide ? beside : 0;
  return { person, isOnLeft, beside, left: isOnLeft ? room : 0, right: isOnLeft ? 0 : room };
}
