import { screen } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";

/** Opens a Select and picks the option with that accessible name. Options
 *  are portaled outside any row, so they are found from `screen`. */
export async function pickOption(
  user: UserEvent,
  trigger: HTMLElement,
  name: string | RegExp,
): Promise<void> {
  await user.click(trigger);
  await user.click(await screen.findByRole("option", { name }));
}

/** Opens a Select, reads every option's value (`data-value`) and closes it. */
export async function optionValues(user: UserEvent, trigger: HTMLElement): Promise<string[]> {
  await user.click(trigger);
  const options = await screen.findAllByRole("option");
  const values = options.map((o) => o.getAttribute("data-value") ?? "");
  await user.keyboard("{Escape}");
  return values;
}
