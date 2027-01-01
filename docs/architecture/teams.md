# Teams

## Purpose

A **team** is a FIRST robotics team, FRC or FTC. Onshape **organizations**
register one, or anybody signed in creates one, and either can invite people. An organization is an enterprise or an
educator plan's classroom. Teams are anonymous and unverified: a team is its
own id, which claims a FIRST number, and several teams may claim one number.

A team gets:

- **Context without asking.** Work in a document a registered organization owns
  is credited to its team. Work anywhere else goes to the team the user chose.
- **Usage credited to the team** as well as the user. A members-only page ranks
  the team in every feature against the other teams of its program, anonymously,
  with gold, silver and bronze medals.
- **Team settings**, set by its admins:
    - team favorites, above each member's saved parts, and whether members may
      edit them;
    - an order of preferred vendors;
    - team colors, offered by the Color control;
    - whether its robots in Aster are protected ([aster.md](./aster.md)).
- **Shared recents**: what any member inserted in the team's context.

It is not:

- **Library editing.** A library's admin team (see [auth.md](./auth.md)) is an
  Onshape team that decides who edits a library. Nothing here grants a library
  access level. In this document and its code, "team" means a FIRST team.
- **A second roster for an organization.** An organization's people are the
  team's members, and its admins the team's admins, unless the team names an
  Onshape team as its admin team. Those are synced from Onshape, and nobody
  edits them here. Only whoever was invited is managed here.
- **A list of Onshape's people.** The app knows them only by Onshape user id,
  and shows nobody who they are. A team's admins see who was invited, by name.
  A robot's comments name whoever wrote them, to its team alone.

## Invariants

- A company and subteam belong to at most one team; a company joins a team at
  most once.
- Only a company's admin, as Onshape reports it, registers that company.
- `applyRosters` is the only writer of `team_members`, from the rosters and
  admin team Onshape listed and from `team_invited_members`. A sync never
  changes who was invited or their role, and no route changes who Onshape
  listed.
- A team with anyone invited always has an admin: `requireAdminLeft` refuses
  what would leave it none, since nobody could then make one.
- A team has one invite link at most. It makes members, never admins, stops
  working after `INVITE_DAYS`, and ends when anyone is removed, who could
  otherwise come back by it.
- Whoever creates a team is its admin. The last one out deletes it, but not
  while it has robots or an organization.
- With an admin team, its members and invited admins are the team's admins and
  nobody else is.
  Without one, a team's admins administer one of its organizations or a
  subteam, as Onshape last listed.
- Setting an admin team needs the caller in it, so an admin can't lock
  themselves out.
- A solo team is never shown, named, credited with a use or ranked, and nobody
  but its owner is on it. `getMemberships` leaves it out, and only a robot's own
  access and list read it.
- `resolveTeamContext` is the one place that decides a use's team.
- A use is credited to a team only while the user is its member.
- Team context never changes what a request does, only where it is counted.
  Resolving it never fails a request: a failure gives no team.
- Only registration, a sync, setting an admin team, and
  `/api/teams/context` for a company's document call Onshape. Whether the
  caller administers a company is asked at most once a day
  (`company-admin:`). A launch syncs a roster at most once a day, and only a
  company admin's.
- Team favorites, recents and the report are read only by the team's members.
- The report never names another team, and never ranks or draws a distribution
  among fewer than `MIN_RANKED_TEAMS`.
- No route lists or counts the members Onshape listed. Only a team's admins see
  those invited, and nobody is shown an account's email address but its owner.
- Every global rollup counts a use the same with a team or without.
- Every team rollup is derivable from the event log alone.
- Vendor ranking orders results; it never filters them.
- Under **Require** no inserted part's Vendor, nor Auto Assembly's, is anything
  but Generic where Generic is offered; under **Ban** none is Generic where
  another is offered. The server holds it, not only the menu.
- A team's vendor preference never changes a vendor somebody chose, a
  saved part's or recent's, or a search hit's.

## Decisions

- **Teams are anonymous and unverified.** Nothing proves an organization is the
  team it claims, and nothing needs to: no team sees another, so a false claim
  only misplaces its own numbers. A team is a UUID so two claims of one number
  stay apart.
- **Registration needs a company admin.** Anyone who edits a school's documents
  could otherwise point the whole school at a team. Onshape's company record
  says who administers it, at one call per registration.
- **Membership synced from Onshape's lists.** The people who run a school's
  Onshape already decide who is in it and who administers it. Listing a
  company's people needs one of its admins, so a sync runs under an admin's
  session: at registration, on their launch, or from **Sync members**.
- **An admin team, optionally.** A company's admins are often IT staff or one
  teacher, not the team's leads. An Onshape team the team names decides its
  admins instead, and is still Onshape's word.
- **Invites beside Onshape's lists, not in place of them.** A team with no
  organization of its own, or with students outside it, couldn't otherwise
  share a robot. Kept apart, neither can undo the other.
- **One link, not an invitation each.** A team posts it where it already
  talks, and nobody types forty addresses. Admins are made from the member
  list, so a link that leaks never gives away the team.
- **A team names a FIRST team, listed or not.** Its program decides its vendors
  and who it's ranked among. FIRST's list can be behind, or never read for want
  of a key, and nobody should wait on it: a number is enough, and its name shows
  once FIRST lists it.
- **Someone on their own has a hidden team.** `teams.solo_user_id` marks it, and
  it holds their robots, so that every rule about who sees and changes a robot
  stays one rule.
- **A Team button, not a settings section.** A team is something people switch
  and run, not a preference, and registering opens straight from it in the
  document that needs it.
- **A subteam narrows an organization.** A school enterprise often holds an FRC
  and an FTC team. Its documents are the enterprise's, never a subteam's, so the
  document can't say which. Each team names an Onshape team, and the
  user's own membership decides; on both, their choice does.
- **Context from the document, then the choice.** The document someone edits
  says which team the work is for better than anything they would pick. A
  personal document says nothing, so the choice fills the gap. Nobody is put on
  Personal without choosing it.
- **The document's owner is cached in KV.** An insert names its target
  document, and asking Onshape who owns it would cost a call per use. Losing it
  only falls back to the choice.
- **Ranked per active member.** A team of forty would otherwise outrank a team
  of five on size alone.
- **Ranked by percentile, among ten or more.** A fixed count would make gold
  trivial in a quiet feature and unreachable in a busy one. Fewer than ten teams
  would let a team work out who the others are.
- **A team's year runs September to August.** FRC's season is January to April,
  but its teams design all autumn; one window serves both programs.
- **Members-only, not on the public dashboard.** The dashboard reports only
  aggregates. A team's own numbers are about a handful of people, so only they
  see them.
- **Team rollups beside the global ones.** Keying every rollup by team would
  multiply rows for every reader that doesn't care. Two narrow tables hold what
  the team page reads.
- **Team favorites and recents in tables of their own.** A user's rows are keyed
  and trimmed by user; the team's are keyed and trimmed by team, and each list
  stays one indexed query.
- **A nightly FIRST refresh into D1.** Registration searches the list as someone
  types, and FIRST's API is rate limited and changes only as teams register.
- **One Color control.** Parts spell a color as channels or text, and a person
  picking one shouldn't need to know which. Named-option lists are left alone,
  since they can't take an arbitrary color.
