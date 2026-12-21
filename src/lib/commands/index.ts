import { help } from "./help";
import { cat, cd, ls, mkdir, rm, touch, tree } from "./filesystem";
import { about, date, echo, neofetch, pwd, whoami } from "./system";
import {
  emacs,
  exit,
  fortune,
  history,
  logout,
  reboot,
  reset,
  sound,
  sudo,
  vim,
  voidCommand,
} from "./misc";
import { serpent } from "./serpent";
import { decode, listen, tune } from "./signal";
import type { Command } from "../types";

export type CommandMap = Record<string, Command>;

export function createCommands(dependencies: {
  clear: Command;
  matrix: Command;
  drift: Command;
}): CommandMap {
  return {
    help,
    clear: dependencies.clear,
    cls: dependencies.clear,
    about,
    neofetch,
    ls,
    cd,
    cat,
    tree,
    touch,
    mkdir,
    rm,
    pwd,
    whoami,
    date,
    echo,
    matrix: dependencies.matrix,
    drift: dependencies.drift,
    fortune,
    void: voidCommand,
    history,
    sound,
    reboot,
    reset,
    serpent,
    decode,
    tune,
    listen,
    sudo,
    exit,
    logout,
    vim,
    emacs,
  };
}
