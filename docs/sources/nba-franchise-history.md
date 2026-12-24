# NBA Franchise History Map

**Added 2026-08-18** as a corroborating reference for `data/mappings/franchise-lineage.json` (built on the `feat/franchise-lineage-naming` branch). Cross-checked against all 30 franchises in that map — zero discrepancies. Specifically resolves the one item `docs/franchise-lineage-audit.md` flagged as medium-confidence: the Texas Chaparrals' one-season (1970-71) rebrand boundary for the San Antonio Spurs franchise, sourced here independently from NBA.com's own guide/stats pages. See `docs/franchise-lineage-audit.md`, "Unresolved decisions requiring explicit approval," item 1 — this closes it out.

## How the NBA assigns team history

| Situation | How history is handled |
|---|---|
| **Team moves or changes its name** | The records and history normally follow the franchise to its new city or name. |
| **NBA awards an expansion team** | The new franchise normally begins with a new record book. |
| **League approves a historical reassignment** | Records can be reassigned by agreement. Charlotte and New Orleans are the major example. |

> **Important distinction:** Franchise continuity and NBA-only statistics are not always identical. The Nets, Nuggets, Pacers, and Spurs retain their ABA heritage, but NBA statistical tables may show ABA totals separately.

## Current teams with earlier identities

| Current team | History credited to the current team | Type of change |
|---|---|---|
| **Atlanta Hawks** | Tri-Cities Blackhawks (1949–51) → Milwaukee Hawks (1951–55) → St. Louis Hawks (1955–68) → Atlanta Hawks | Relocations and renaming |
| **Brooklyn Nets** | New Jersey Americans, ABA (1967–68) → New York Nets, ABA/NBA (1968–77) → New Jersey Nets (1977–2012) → Brooklyn Nets | Relocations and renaming |
| **Charlotte Hornets** | Charlotte Hornets (1988–2002) → no Charlotte team (2002–04) → Charlotte Bobcats (2004–14) → Charlotte Hornets | Historical reassignment |
| **Detroit Pistons** | Fort Wayne Pistons (1948–57) → Detroit Pistons | Relocation |
| **Philadelphia 76ers** | Syracuse Nationals (1949–63) → Philadelphia 76ers | Relocation and renaming |
| **Washington Wizards** | Chicago Packers (1961–62) → Chicago Zephyrs (1962–63) → Baltimore Bullets (1963–73) → Capital Bullets (1973–74) → Washington Bullets (1974–97) → Washington Wizards | Relocations and renaming |
| **Denver Nuggets** | Denver Rockets, ABA (1967–74) → Denver Nuggets, ABA/NBA | Renaming and entry into NBA |
| **Oklahoma City Thunder** | Seattle SuperSonics (1967–2008) → Oklahoma City Thunder | Relocation and renaming |
| **Utah Jazz** | New Orleans Jazz (1974–79) → Utah Jazz | Relocation |
| **Golden State Warriors** | Philadelphia Warriors (1946–62) → San Francisco Warriors (1962–71) → Golden State Warriors | Relocation and renaming |
| **LA Clippers** | Buffalo Braves (1970–78) → San Diego Clippers (1978–84) → LA Clippers | Relocations and renaming |
| **Los Angeles Lakers** | Minneapolis Lakers (1948–60) → Los Angeles Lakers | Relocation |
| **Sacramento Kings** | Rochester Royals (1948–57) → Cincinnati Royals (1957–72) → Kansas City–Omaha Kings (1972–75) → Kansas City Kings (1975–85) → Sacramento Kings | Relocations and renaming |
| **Houston Rockets** | San Diego Rockets (1967–71) → Houston Rockets | Relocation |
| **Memphis Grizzlies** | Vancouver Grizzlies (1995–2001) → Memphis Grizzlies | Relocation |
| **New Orleans Pelicans** | New Orleans Hornets (2002–05) → New Orleans/Oklahoma City Hornets (2005–07) → New Orleans Hornets (2007–13) → New Orleans Pelicans | Temporary relocation and renaming; official history begins in 2002 |
| **San Antonio Spurs** | Dallas Chaparrals, ABA (1967–70) → Texas Chaparrals (1970–71) → Dallas Chaparrals (1971–73) → San Antonio Spurs, ABA/NBA | Relocation, renaming, and entry into NBA |

## Current teams whose city and name have stayed the same

| Current team | History begins | Note |
|---|---:|---|
| **Boston Celtics** | 1946 | Original BAA franchise |
| **New York Knicks** | 1946 | Original BAA franchise |
| **Toronto Raptors** | 1995 | NBA expansion franchise |
| **Chicago Bulls** | 1966 | NBA expansion franchise |
| **Cleveland Cavaliers** | 1970 | NBA expansion franchise |
| **Indiana Pacers** | 1967 | Began in ABA; entered NBA in 1976 |
| **Milwaukee Bucks** | 1968 | NBA expansion franchise |
| **Miami Heat** | 1988 | NBA expansion franchise |
| **Orlando Magic** | 1989 | NBA expansion franchise |
| **Minnesota Timberwolves** | 1989 | NBA expansion franchise |
| **Portland Trail Blazers** | 1970 | NBA expansion franchise |
| **Phoenix Suns** | 1968 | NBA expansion franchise |
| **Dallas Mavericks** | 1980 | NBA expansion franchise |

## The Charlotte–New Orleans exception

The original Charlotte Hornets moved to New Orleans in 2002. The NBA then awarded Charlotte a separate expansion franchise, the Bobcats, which began playing in 2004.

When the Bobcats reclaimed the Hornets name in 2014, the NBA and the two organizations divided their official histories by location:

- **Charlotte Hornets:** Charlotte seasons from 1988–2002, plus the Bobcats/Hornets seasons from 2004 onward.
- **New Orleans Pelicans:** New Orleans seasons beginning in 2002–03.
- The physical organization moved from Charlotte to New Orleans, but the old Charlotte records were later returned to Charlotte.

## Other commonly confused cases

- **Seattle and Oklahoma City:** The NBA currently treats the Seattle SuperSonics and Oklahoma City Thunder as one continuous franchise. Seattle's 1979 championship is therefore included in the Thunder franchise history.
- **The two Baltimore Bullets:** The Baltimore Bullets that folded during the 1954–55 season have no connection to the current Washington Wizards. The Wizards' lineage comes from the Chicago Packers franchise founded in 1961, which later used the Baltimore Bullets name.
- **Defunct teams:** An old team that folded does not automatically transfer its history to a newer team in the same city.

## Sources

- [2025–26 Official NBA Guide](https://www.nba.com/news/nba-guide)
- [NBA Franchise History](https://www.nba.com/stats/history)
- [Charlotte Hornets: statistical information, records, and history return to Charlotte](https://www.nba.com/hornets/charlotte-hornets-name-returns-carolinas)
- [New Orleans Pelicans: franchise history begins with the 2002–03 season](https://www.nba.com/pelicans/news/5-things-to-know-about-the-pelicans-on-sept-30-2024)
- [Oklahoma City Thunder championship history](https://www.nba.com/news/oklahoma-city-thunders-nba-championships)
- [NBA history of the original BAA teams](https://www.nba.com/news/what-were-the-original-nba-teams)
