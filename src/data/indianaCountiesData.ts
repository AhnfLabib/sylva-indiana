import { RegionId } from './indianaForestData';

export interface IndianaCountyRecord {
  fips: string;
  name: string;
  regionId: RegionId;
  canopyCoverPct: number; // USFS FIA county-level forest/canopy estimate (%)
  forestAcres: number;
  ecmSharePct: number; // % of local forest canopy associated with ECM guild
  landmark?: string;
}

// Authoritative USFS FIA Indiana 4-unit county assignments & calibrated county canopy density
// Units:
// - knobs (17): Brown, Clark, Crawford, Dubois, Floyd, Harrison, Jackson, Lawrence, Monroe, Morgan, Orange, Owen, Perry, Scott, Spencer, Warrick, Washington
// - lower-wabash (14): Clay, Daviess, Gibson, Greene, Knox, Martin, Parke, Pike, Posey, Putnam, Sullivan, Vanderburgh, Vermillion, Vigo
// - upland-flats (9): Dearborn, Fayette, Franklin, Jefferson, Jennings, Ohio, Ripley, Switzerland, Union
// - northern (52): remaining glaciated central & northern counties

const KNOBS_COUNTIES: Record<string, [number, number, number, string?]> = {
  Brown: [78.4, 156_000, 74, 'Brown County SP & Yellowwood SF'],
  Perry: [75.2, 184_000, 72, 'Hoosier National Forest (Tell City District)'],
  Crawford: [74.6, 146_000, 73, 'Hoosier NF & O’Bannon Woods'],
  Orange: [61.2, 156_000, 70, 'Hoosier NF & Pioneer Mothers Memorial Forest'],
  Monroe: [56.8, 144_000, 68, 'Morgan-Monroe SF & IU Phillips Lab Research Plots'],
  Owen: [55.1, 136_000, 66, 'Owen-Putnam SF & McCormick’s Creek'],
  Lawrence: [51.8, 149_000, 67, 'Hoosier NF & Spring Mill Old-Growth Woods'],
  Harrison: [49.4, 153_000, 66, 'Harrison-Crawford State Forest'],
  Washington: [47.2, 155_000, 65, 'Jackson-Washington State Forest'],
  Jackson: [45.8, 149_000, 64, 'Starve Hollow & Muscatatuck Lowlands'],
  Floyd: [44.2, 42_000, 63, 'Knobstone Escarpment'],
  Morgan: [42.6, 111_000, 64, 'Morgan-Monroe State Forest (HEE)'],
  Clark: [42.1, 101_000, 65, 'Clark State Forest (Oldest IN State Forest)'],
  Scott: [38.9, 47_000, 60, 'Hardy Lake & Knobs Transition'],
  Dubois: [37.4, 103_000, 61, 'Ferdinand State Forest'],
  Warrick: [32.8, 81_000, 56, 'Scales Lake & Ohio River Bluffs'],
  Spencer: [29.6, 75_000, 54, 'Lincoln State Park & Ohio River Corridor'],
};

const LOWER_WABASH_COUNTIES: Record<string, [number, number, number, string?]> = {
  Martin: [71.5, 154_000, 68, 'Martin State Forest & Crane Naval Forest'],
  Pike: [46.2, 99_000, 56, 'Pike State Forest & Patoka River NWR'],
  Greene: [44.8, 155_000, 58, 'Greene-Sullivan State Forest'],
  Parke: [41.2, 117_000, 59, 'Turkey Run & Shades State Parks'],
  Putnam: [35.6, 109_000, 56, 'Big Walnut Nature Preserve'],
  Clay: [31.4, 72_000, 53, 'Eel River Hardwoods'],
  Sullivan: [28.6, 82_000, 51, 'Wabash River Bottomlands'],
  Vermillion: [27.4, 45_000, 52, 'Wabash Valley Bluffs'],
  Vigo: [26.8, 69_000, 49, 'Wabash River Floodplain Corridor'],
  Daviess: [22.4, 62_000, 50, 'White River Bottomlands'],
  Gibson: [21.8, 68_000, 46, 'Patoka & Wabash Confluence'],
  Posey: [20.5, 54_000, 45, 'Harmonie SP & Twin Swamps Cypress'],
  Vanderburgh: [19.4, 29_000, 47, 'Wesselman Woods Old-Growth Forest'],
  Knox: [14.8, 49_000, 44, 'Lower Wabash Alluvial Plain'],
};

const UPLAND_FLATS_COUNTIES: Record<string, [number, number, number, string?]> = {
  Switzerland: [49.2, 70_000, 60, 'Ohio River Breaks'],
  Ohio: [46.4, 26_000, 59, 'Laughery Creek Slopes'],
  Jefferson: [44.1, 102_000, 61, 'Big Oaks NWR & Clifty Falls'],
  Dearborn: [43.2, 84_000, 58, 'Whitewater-Ohio Bluffs'],
  Franklin: [41.8, 103_000, 59, 'Brookville Lake & Whitewater Valley'],
  Jennings: [41.2, 99_000, 62, 'Big Oaks NWR & Muscatatuck Flatwoods'],
  Ripley: [34.4, 98_000, 60, 'Versailles State Park & Big Oaks NWR'],
  Fayette: [24.6, 34_000, 52, 'Whitewater Valley Till Plain'],
  Union: [21.8, 23_000, 51, 'Whitewater Memorial SP'],
};

const NORTHERN_COUNTIES: Record<string, [number, number, number, string?]> = {
  Porter: [25.4, 68_000, 52, 'Indiana Dunes National Park'],
  Steuben: [24.2, 48_000, 54, 'Pokagon SP & Morainal Oak Openings'],
  Fountain: [23.8, 60_000, 52, 'Portland Arch Nature Preserve'],
  LaPorte: [21.4, 82_000, 49, 'Kankakee & Dunes Hardwood Belt'],
  Bartholomew: [21.2, 55_000, 53, 'Driftwood & Flatrock Rivers'],
  Marion: [19.6, 50_000, 41, 'Eagle Creek Park & White River Canopy'],
  Starke: [19.4, 38_000, 51, 'Kankakee Sand Ridges'],
  Pulaski: [18.8, 52_000, 52, 'Tippecanoe River State Park'],
  LaGrange: [18.2, 44_000, 48, 'Pigeon River Fish & Wildlife Area'],
  Montgomery: [17.8, 57_000, 50, 'Sugar Creek Canyon & Shades'],
  Noble: [17.4, 46_000, 47, 'Chain O’Lakes Hardwood Moraines'],
  'St. Joseph': [17.2, 50_000, 46, 'St. Joseph River & Potato Creek'],
  Wabash: [16.8, 44_000, 46, 'Salamonie & Mississinewa Forests'],
  Elkhart: [16.4, 49_000, 44, 'Elkhart River Woodlots'],
  Miami: [16.2, 39_000, 45, 'Mississinewa River Corridor'],
  Lake: [15.8, 50_000, 44, 'Calumet Dune & Swale Oak Savanna'],
  Kosciusko: [15.4, 53_000, 46, 'Glacial Lake Woodlots'],
  DeKalb: [14.8, 34_000, 43, 'Cedar Creek Canyon'],
  Allen: [14.4, 61_000, 42, 'Fox Island & Maumee Riparian Forest'],
  Warren: [14.2, 33_000, 49, 'Fall Creek Gorge & Pine Creek'],
  Whitley: [14.1, 30_000, 44, 'Eel River Moraine Woods'],
  Marshall: [13.9, 39_000, 45, 'Yellow River Woodlots'],
  Wayne: [13.8, 36_000, 45, 'Whitewater Gorge & Hayes Arboretum'],
  Cass: [13.6, 36_000, 44, 'Wabash & Eel River Confluence'],
  Huntington: [13.4, 33_000, 44, 'Roush & Salamonie Reservoirs'],
  Tippecanoe: [13.2, 42_000, 45, 'Purdue Martell Forest & Wabash Valley'],
  Decatur: [13.1, 31_000, 46, 'Sand Creek Hardwood Ravines'],
  Fulton: [12.9, 30_000, 45, 'Tippecanoe River Corridor'],
  Jasper: [12.4, 44_000, 49, 'Jasper-Pulaski Oak Barrens'],
  Hendricks: [12.2, 32_000, 43, 'White Lick Creek Corridor'],
  Hamilton: [11.9, 30_000, 41, 'White River & Strawtown Koteewi'],
  Johnson: [11.6, 24_000, 44, 'Atterbury & Sugar Creek'],
  Carroll: [11.4, 27_000, 44, 'Tippecanoe & Wabash Bluffs'],
  White: [10.8, 35_000, 44, 'Tippecanoe Lakes Corridor'],
  Newton: [10.6, 27_000, 50, 'Kankakee Sands Oak Savanna'],
  Wells: [10.2, 24_000, 41, 'Ouabache State Park'],
  Grant: [9.8, 26_000, 41, 'Mississinewa Riparian Belt'],
  Madison: [9.6, 28_000, 40, 'Mounds State Park & White River'],
  Delaware: [9.4, 24_000, 40, 'White River & Ginn Woods'],
  Henry: [9.2, 23_000, 42, 'Summit Lake & Big Blue River'],
  Shelby: [8.8, 23_000, 42, 'Big Blue & Flatrock Rivers'],
  Boone: [8.4, 23_000, 41, 'Eagle Creek Headwaters'],
  Adams: [8.2, 18_000, 39, 'Wabash & St. Marys Corridors'],
  Jay: [8.1, 20_000, 40, 'Limberlost & Salamonie'],
  Randolph: [7.8, 22_000, 40, 'White River Headwaters'],
  Blackford: [7.6, 8_000, 39, 'Salamonie Woodlots'],
  Hancock: [7.4, 14_000, 39, 'Brandywine Creek Corridor'],
  Rush: [6.8, 18_000, 41, 'Flatrock River Woodlots'],
  Howard: [6.4, 12_000, 38, 'Wildcat Creek Corridor'],
  Clinton: [5.2, 13_000, 38, 'South Fork Wildcat Creek'],
  Tipton: [3.4, 6_000, 36, 'Cicero Creek Agricultural Plain'],
  Benton: [2.4, 6_000, 35, 'Grand Prairie Till Plain'],
};

const COUNTY_LOOKUP = new Map<
  string,
  { regionId: RegionId; canopyCoverPct: number; forestAcres: number; ecmSharePct: number; landmark?: string }
>();

function registerGroup(
  regionId: RegionId,
  entries: Record<string, [number, number, number, string?]>
) {
  for (const [name, [canopyCoverPct, forestAcres, ecmSharePct, landmark]] of Object.entries(entries)) {
    COUNTY_LOOKUP.set(name, { regionId, canopyCoverPct, forestAcres, ecmSharePct, landmark });
  }
}

registerGroup('knobs', KNOBS_COUNTIES);
registerGroup('lower-wabash', LOWER_WABASH_COUNTIES);
registerGroup('upland-flats', UPLAND_FLATS_COUNTIES);
registerGroup('northern', NORTHERN_COUNTIES);

export function getCountyMetadata(fips: string, name: string): IndianaCountyRecord {
  const found = COUNTY_LOOKUP.get(name);
  if (found) {
    return {
      fips,
      name,
      regionId: found.regionId,
      canopyCoverPct: found.canopyCoverPct,
      forestAcres: found.forestAcres,
      ecmSharePct: found.ecmSharePct,
      landmark: found.landmark,
    };
  }
  return {
    fips,
    name,
    regionId: 'northern',
    canopyCoverPct: 12.0,
    forestAcres: 28_000,
    ecmSharePct: 44,
  };
}

export function getCountyCanopyColor(canopyCoverPct: number): string {
  if (canopyCoverPct >= 62) return '#1b5e4b';
  if (canopyCoverPct >= 45) return '#3a7c68';
  if (canopyCoverPct >= 30) return '#6e9f8e';
  if (canopyCoverPct >= 18) return '#a4c2b6';
  if (canopyCoverPct >= 10) return '#ccddd6';
  return '#e7efeb';
}
