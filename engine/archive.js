// An editorial selection of primary records. Times are ground elapsed time (GET).
// A blank time means that the cited record describes an interval without a single timestamp.
export const sources = [
  { id: 'chronology', title: 'Accident chronology', url: 'https://www.nasa.gov/history/detailed-chronology-of-events-surrounding-the-apollo-13-accident/', publisher: 'NASA History Office' },
  { id: 'timeline', title: 'Apollo 13 flight timeline', url: 'https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_13h_Timeline.htm', publisher: 'NASA · SP-4029' },
  { id: 'summary', title: 'Apollo by the Numbers', url: 'https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_13a_Summary.htm', publisher: 'NASA · SP-4029' },
  { id: 'report', title: 'Apollo 13 Mission Report', url: 'https://apollojournals.org/afj/ap13fj/pdf/a13-mission-report-197007.pdf', catalogueUrl: 'https://ntrs.nasa.gov/citations/19710003598', publisher: 'NASA Manned Spacecraft Center · MSC-02680' },
  { id: 'voice', title: 'Technical air-to-ground transcript', url: 'https://www.nasa.gov/wp-content/uploads/2026/01/as13-tec.pdf', publisher: 'NASA Manned Spacecraft Center' },
  { id: 'details', title: 'Apollo 13 mission details', url: 'https://www.nasa.gov/missions/apollo/apollo-13-mission-details/', publisher: 'NASA' },
  { id: 'overview', title: 'Apollo 13 mission overview', url: 'https://www.nasa.gov/mission/apollo-13/', publisher: 'NASA' },
];

// Each event has the public citation on which its summary depends. The short
// title and search aliases are editorial. They are never represented as quotes.
export const events = [
  {
    id: 'launch', label: 'Launch from Kennedy', time: '000:00:00',
    summary: 'Jim Lovell, Jack Swigert and Fred Haise left Kennedy Space Center on April 11, 1970. Their planned lunar landing site was Fra Mauro.',
    sourceId: 'overview', loc: 'Mission overview and crew', aliases: 'launch departure liftoff date crew destination commander pilot',
  },
  {
    id: 'outbound-course', label: 'Landing course selected', time: '030:40:49.65',
    summary: 'An outbound correction moved the spacecraft off its free-return path and onto the trajectory for the planned lunar landing.',
    sourceId: 'timeline', loc: 'GET 030:40:49.65, midcourse correction', aliases: 'outbound original trajectory moon landing course',
  },
  {
    id: 'gauge-anomaly', label: 'Quantity gauge goes off-scale', time: '046:40:05',
    summary: 'Oxygen tank 2 indicated more than 100 percent full shortly after a routine fan cycle. The faulty reading persisted.',
    sourceId: 'timeline', loc: 'GET 046:40:02–051:07:44, quantity indication', aliases: 'gauge fan sensor anomaly first warning indication',
  },
  {
    id: 'tank-rupture', label: 'Oxygen tank rupture', time: '055:54:53.555',
    summary: 'Tank 2 lost pressure as a voltage alarm sounded on main bus B. At the same moment the spacecraft briefly stopped sending telemetry.',
    sourceId: 'chronology', loc: 'GET 055:54:53.555–055:54:55.350', aliases: 'explosion oxygen tank 2 rupture bang service module electrical alarm accident',
  },
  {
    id: 'fuel-flow', label: 'Fuel cells lose their oxygen', time: '055:55:01',
    summary: 'Oxygen flow to fuel cells 1 and 3 fell nearly to zero. The cells depended on this supply to generate electricity.',
    sourceId: 'chronology', loc: 'GET 055:54:43 and 055:55:01', aliases: 'oxygen feed starved electrical power fuel cells failure loss',
  },
  {
    id: 'crew-call', label: 'Houston receives the warning', time: '055:55:20',
    summary: 'Swigert radioed, “Okay, Houston, we’ve had a problem here.” Fifteen seconds later Lovell identified the low voltage on main bus B.',
    sourceId: 'chronology', loc: 'GET 055:55:20–055:55:35, Swigert and Lovell', aliases: 'Houston problem radio crew spoke first call main B bus undervolt quote',
  },
  {
    id: 'venting', label: 'Lovell spots venting', time: '056:09:07',
    summary: 'Lovell saw gas escaping outside the spacecraft. At Mission Control, pressure readings showed that the remaining oxygen supply was falling.',
    sourceId: 'summary', loc: 'Translunar coast, GET 056:09:07 and subsequent pressure readings', aliases: 'venting gas leak oxygen disappearing window Lovell saw',
  },
  {
    id: 'final-cell', label: 'Last fuel cell shut down', time: '058:00',
    summary: 'The crew shut down fuel cell 2. The command module computer and navigation platform followed ten minutes later.',
    sourceId: 'timeline', loc: 'GET 058:00–058:10, shutdown sequence', aliases: 'fuel cell electricity blackout command module powerdown emergency shutdown',
  },
  {
    id: 'lifeboat-active', label: 'Aquarius becomes the lifeboat', time: '058:40',
    summary: 'Aquarius supplied oxygen and electrical power for the journey home. The crew transferred the guidance reference and shut down the command and service module systems.',
    sourceId: 'summary', loc: 'Translunar coast, paragraph ending at GET 058:40', aliases: 'lifeboat shelter refuge survival lunar module crew transfer habitat',
  },
  {
    id: 'free-return-burn', label: 'Free-return course restored', time: '061:29:43.49',
    summary: 'The lunar module descent engine fired for 34.23 seconds. This maneuver returned the docked spacecraft to a path that looped around the Moon toward Earth.',
    sourceId: 'summary', loc: 'Translunar coast, GET 061:29:43.49', aliases: 'free return trajectory course correction engine burn first get back home',
  },
  {
    id: 'pc2-burn', label: 'Return flight accelerated', time: '079:27:38.95',
    summary: 'After the lunar flyby, the descent engine fired for 263.82 seconds to shorten the trip home. Controllers had selected a Pacific recovery area.',
    sourceId: 'summary', loc: 'Translunar coast, GET 079:27:38.95, transearth injection', aliases: 'PC+2 PC2 perilune second burn Pacific landing target accelerate speed',
  },
  {
    id: 'ground-design', label: 'Houston tests a filter adapter', time: '083:54:15',
    summary: 'Mission Control told Haise that a bag from a cooling garment had worked in a ground test. Tape and a stiff book cover would also be needed.',
    sourceId: 'voice', sourceFragment: '#page=387', loc: 'Tape 56/3, printed pp. 380–381, GET 083:54:15', aliases: 'ground test design filter engineering parts bag tape cardboard Houston',
  },
  {
    id: 'co2-rise', label: 'Cabin CO₂ approaches the limit', time: '≈085:30',
    summary: 'Three crew members had used the primary lunar module cartridge for about 27 hours. A secondary cartridge replaced it as indicated carbon dioxide reached 14.9 mm Hg during LM cartridge operation.',
    sourceId: 'report', sourceFragment: '#page=54', loc: '§6.7 Environmental Control, printed p. 6-10', aliases: 'carbon dioxide concentration cabin air CO2 rise scrubber saturated partial pressure 14.9',
  },
  {
    id: 'adapter-assembly', label: 'Square cartridges adapted', time: '091:10:26',
    summary: 'Swigert reported the first adapter assembly complete. The crew fitted an Odyssey cartridge to an Aquarius suit hose to scrub the cabin air.',
    sourceId: 'voice', sourceFragment: '#page=426', loc: 'Tape 62/3–4, printed pp. 419–420, GET 091:10:26–091:12:30', aliases: 'square round peg hole carbon dioxide filter canister adapter mailbox improvised duct tape lithium hydroxide CO2 scrubber',
  },
  {
    id: 'co2-recovery', label: 'Cabin readings recover', time: '',
    summary: 'With the supplemental cartridges in use, the indicated reading stayed between 0.1 and 1.8 mm Hg. The mission report records the range across the operating period.',
    sourceId: 'report', sourceFragment: '#page=54', loc: '§6.7 Environmental Control, cartridge performance, printed p. 6-10', aliases: 'measured outcome result validation range air quality success 0.1 1.8 mmHg',
  },
  {
    id: 'battery-charge', label: 'Entry batteries recharged', time: '112:05',
    summary: 'Power flowed from Aquarius to Odyssey at 112:05. Charging of battery A began fifteen minutes later, with battery B following at 126:10.',
    sourceId: 'timeline', loc: 'GET 112:05–128:10, power transfer and battery charging', aliases: 'power transfer electricity recharge battery batteries entry command module',
  },
  {
    id: 'service-separation', label: 'Damaged module photographed', time: '138:01:48',
    summary: 'After the service module separated, the crew saw and photographed a missing exterior panel next to the high-gain antenna.',
    sourceId: 'summary', loc: 'Transearth coast, GET 138:01:48, observations after separation', aliases: 'photograph damage service module jettison missing panel antenna visual evidence',
  },
  {
    id: 'cm-restart', label: 'Odyssey powered up for entry', time: '140:10',
    summary: 'Odyssey returned to full power about two and a half hours before atmospheric entry. Its computer and guidance platform were aligned for the final approach.',
    sourceId: 'report', sourceFragment: '#page=81', loc: '§8.9.5 Command Module Activation, printed p. 8-16', aliases: 'Odyssey command module reentry restart regain power activation guidance entry',
  },
  {
    id: 'lunar-jettison', label: 'Aquarius released', time: '141:30:00.2',
    summary: 'The crew held on to Aquarius until roughly seventy minutes before entry to conserve Odyssey’s electrical supply. Pressure in the tunnel separated the vehicles.',
    sourceId: 'summary', loc: 'Transearth coast, GET 141:30:00.2', aliases: 'jettison detached lifeboat undock separation tunnel reentry',
  },
  {
    id: 'splashdown', label: 'Pacific splashdown', time: '142:54:41',
    summary: 'Odyssey splashed down in the South Pacific on April 17, 1970 at 18:07:41 UTC. All three astronauts returned safely.',
    sourceId: 'summary', loc: 'Recovery, splashdown at 18:07:41 GMT on April 17', aliases: 'return home crew survived recovery ocean landing date splashdown',
  },
];

export const entities = [
  ['tank-two', 'Oxygen tank 2', 'system', 'Service module cryogenic oxygen tank.', 'chronology'],
  ['fuel-cells', 'Fuel cells', 'system', 'Service module generators used oxygen and hydrogen to provide electricity and water.', 'details'],
  ['aquarius', 'Aquarius', 'system', 'The lunar module supported the three astronauts during their return.', 'details'],
  ['odyssey', 'Odyssey', 'system', 'The command module carried the crew through atmospheric entry.', 'details'],
  ['descent-engine', 'Descent engine', 'system', 'The lunar module engine performed the two major return maneuvers.', 'summary'],
  ['entry-batteries', 'Entry batteries', 'system', 'Command module batteries reserved for the return through the atmosphere.', 'summary'],
  ['cartridges', 'LiOH cartridges', 'system', 'Lithium hydroxide cartridges absorbed carbon dioxide from cabin air.', 'details'],
  ['suit-loop', 'Suit circuit', 'system', 'Aquarius circulated cabin air through adapted cartridges using its suit hoses.', 'report'],
  ['lovell', 'Jim Lovell', 'person', 'Apollo 13 commander.', 'overview'],
  ['swigert', 'Jack Swigert', 'person', 'Apollo 13 command module pilot.', 'overview'],
  ['haise', 'Fred Haise', 'person', 'Apollo 13 lunar module pilot.', 'overview'],
  ['mission-control', 'Mission Control', 'operation', 'Flight controllers and support teams worked in Houston.', 'details'],
].map(([id, label, kind, summary, sourceId]) => ({ id, label, kind, summary, sourceId, time: '' }));

// 'evidence' edges connect observations a researcher can follow. Other edges
// identify the hardware, participants, and operations visible on the full map.
export const evidenceLinks = [
  ['gauge-anomaly', 'PRECEDED', 'tank-rupture', 'preceded', 'timeline'],
  ['tank-rupture', 'INTERRUPTED', 'fuel-flow', 'interrupted supply', 'summary'],
  ['tank-rupture', 'PROMPTED', 'crew-call', 'prompted warning', 'chronology'],
  ['tank-rupture', 'CORROBORATED_BY', 'venting', 'corroborated by', 'summary'],
  ['fuel-flow', 'ESCALATED_TO', 'final-cell', 'loss extended to', 'summary'],
  ['final-cell', 'NECESSITATED', 'lifeboat-active', 'necessitated', 'summary'],
  ['tank-rupture', 'CORROBORATED_BY', 'service-separation', 'damage confirmed by', 'summary'],
  ['outbound-course', 'REVERSED_BY', 'free-return-burn', 'reversed by', 'summary'],
  ['free-return-burn', 'FOLLOWED_BY', 'pc2-burn', 'followed by', 'summary'],
  ['ground-design', 'IMPLEMENTED_AS', 'adapter-assembly', 'implemented as', 'voice'],
  ['co2-rise', 'ADDRESSED_BY', 'adapter-assembly', 'addressed by', 'report'],
  ['adapter-assembly', 'VERIFIED_BY', 'co2-recovery', 'verified by', 'report'],
  ['battery-charge', 'ENABLED', 'cm-restart', 'enabled', 'report'],
  ['cm-restart', 'PRECEDED', 'lunar-jettison', 'preceded', 'timeline'],
  ['lunar-jettison', 'PRECEDED', 'splashdown', 'preceded', 'timeline'],
];

export const entityLinks = [
  ['launch', 'CARRIED', 'lovell'], ['launch', 'CARRIED', 'swigert'], ['launch', 'CARRIED', 'haise'],
  ['gauge-anomaly', 'MEASURED', 'tank-two'], ['tank-rupture', 'OCCURRED_IN', 'tank-two'],
  ['tank-rupture', 'DISABLED', 'fuel-cells'], ['fuel-flow', 'AFFECTED', 'fuel-cells'],
  ['crew-call', 'REPORTED_BY', 'swigert'], ['crew-call', 'RECEIVED_BY', 'mission-control'],
  ['venting', 'OBSERVED_BY', 'lovell'], ['final-cell', 'AFFECTED', 'fuel-cells'],
  ['lifeboat-active', 'ACTIVATED', 'aquarius'], ['lifeboat-active', 'POWERED_DOWN', 'odyssey'],
  ['free-return-burn', 'USED', 'descent-engine'], ['pc2-burn', 'USED', 'descent-engine'],
  ['ground-design', 'TESTED_BY', 'mission-control'], ['ground-design', 'RELAYED_TO', 'haise'],
  ['co2-rise', 'MEASURED_IN', 'aquarius'], ['adapter-assembly', 'USED', 'cartridges'],
  ['adapter-assembly', 'CONNECTED_TO', 'suit-loop'], ['adapter-assembly', 'REPORTED_BY', 'swigert'],
  ['co2-recovery', 'MEASURED_IN', 'aquarius'], ['battery-charge', 'CHARGED', 'entry-batteries'],
  ['battery-charge', 'POWERED_BY', 'aquarius'], ['cm-restart', 'ACTIVATED', 'odyssey'],
  ['lunar-jettison', 'RELEASED', 'aquarius'], ['splashdown', 'RECOVERED', 'odyssey'],
];
