# FRCDesign for AI agents

FRCDesignLib and ConfigLib parts for designing robots with an AI agent: find a part, and get its STEP file, part number,
mass and mate connectors. Then put parts together in an assembly file, which it checks for problems, such as screws that
don't fit, and shows in 3D in your browser. It runs on your computer, with no Onshape account.
You only sign in to show a robot to your team in Aster, FRCDesignApp's site for robot designs, and answer their comments there.

FIRST is about students learning, so it tells your agent to teach: to explain why, to give you ways to go rather than pick one
for you, and to answer the questions you leave on a design. Ask it "why?" as often as you like.

## Install

It needs Node 22 or later.

**Claude Code**

```
/plugin marketplace add frcdesign/agent-plugin
/plugin install frcdesign@frcdesign
```

To get updates automatically, turn on auto-update for `frcdesign` under **Marketplaces** in `/plugin`.

**Codex**

```
codex plugin marketplace add frcdesign/agent-plugin
```

Then install FRCDesign from the plugins directory. To update it, run `codex plugin marketplace upgrade frcdesign`.

**claude.ai**: under **Customize > Plugins**, choose **Add > Add marketplace** and enter `frcdesign/agent-plugin`.

**Any other agent that reads [Agent Skills](https://agentskills.io)**: copy `frcdesign/skills/frc-parts` into its skills
folder, usually `.agents/skills` in your project.

Then ask for a part, like "get me a 1/2 in hex bearing from WCP", or for a mechanism, like "design an intake roller and
show it to me".

To have your agent answer your team's comments on a robot in Aster as they come, ask it to "listen for comments on our robot".

## Changing it

This repository is built from [FRCDesignApp](https://github.com/frcdesign/FRCDesignApp), and each build replaces it. Make
changes there, in `skill/` and `featurescripts/`.

## License

The plugin is AGPL-3.0 ([LICENSE](LICENSE)), as its geometry kernel is. [NOTICE.md](NOTICE.md) lists what it includes.
