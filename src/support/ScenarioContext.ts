import { ColleagueDetails } from '../components/ColleagueCard';

/** Data shared between the steps of one scenario (a fresh instance per scenario). */
export class ScenarioContext {
  colleague?: ColleagueDetails;
  searchText?: string;
  countBeforeFiltering?: number;

  get pickedColleague(): ColleagueDetails {
    if (!this.colleague) throw new Error('No colleague picked: use "Given a colleague is listed"');
    return this.colleague;
  }
}
