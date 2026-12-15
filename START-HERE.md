# Chaitanya’s animated profile

On Windows, right-click the ZIP, choose **Extract All**, then open **preview.html** in the extracted folder. Use the Theme menu to switch between System, Light and Dark. The included cards work offline.

## Rebuild or run a local server

Install Node.js 22 LTS or newer with npm. Open PowerShell in the extracted folder that contains package.json and run:

    npm.cmd ci
    npm.cmd run render
    npm.cmd run preview

Visit http://127.0.0.1:3000/ and press Ctrl+C in PowerShell to stop the server.

Edit profile/config.json to change your profile. Optional: save a square, face-centered photograph as profile/avatar.jpg. Missing log dates display as Undated. Instagram stays inactive until a URL is supplied.

## Activity and repositories

The initial build contains labeled sample activity. To use live public activity, supply GITHUB_TOKEN through your environment, run npm.cmd run fetch, then npm.cmd run render. The fetch script queries the configured username, paginates public owned repositories and language sizes, and stores the result in profile/data/github.json. Without a token it preserves any saved snapshot. Do not save tokens in config.json.

Commits, issues and pull requests use the contribution window from GitHub. Stars are summed across public owned repositories. Language percentages use their combined byte counts. Calendar totals include all contribution types. The current streak allows an incomplete final day; both streaks are bounded by the returned calendar. Only configured projects whose URLs match public owned repositories in the snapshot appear. External collaborations stay excluded. No repository link is guessed.

README.md is the profile page. Its images contain embedded JetBrains Mono subsets and CSS animations. Reduced-motion preferences show each finished card. The GitHub Actions workflow refreshes the cards daily, manually, or after profile source changes when you choose to install it in your own repository. The GitHub environment must permit workflow writes for its refresh commit.
