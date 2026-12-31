export const sessions = ['Hub dyno', 'AWD dyno', 'Remote'];
export const options = { boost: 'Turbo or supercharger', flex: 'Flex fuel', startup: 'Startup file' };

// Stable keys keep common checks intact when the customer changes the setup.
export function prepGroups({ session, boost, flex, startup }) {
  const remote = session === 2;
  return [
    { title: 'Build sheet', items: [
      ['parts', 'List your vehicle, engine, ECU, injectors and modifications. Include part numbers where you have them.'],
      ...(startup ? [
        ['early', 'Submit your build details with your appointment request so we can prepare the startup file.'],
        ['source', 'Have your current base file or original factory file ready. Follow the instructions in your appointment email to send it to EFItrix.'],
        ['later', 'After you receive the startup file, return to your appointment to complete the readiness checks.'],
      ] : [
        ['sheet', 'Submit your build sheet through your appointment link at least 72 hours before tuning.'],
      ]),
    ] },
    { title: 'Vehicle checks', items: [
      ['engine', 'Confirm the engine is mechanically healthy and fix any oil, coolant or fuel leaks.'],
      ['faults', 'Tell us about any warning lights, fault codes or drivability issues before the session.'],
      ['ignition', 'Install fresh spark plugs. Verify the heat range and record the part number and measured gap.'],
      ['sensors', 'Check that the OE sensors are genuine.'],
      ['battery', 'Check battery health. A voltage drop can interrupt logging or ECU programming.'],
      ...(boost ? [
        ['model', 'Note whether the turbo or supercharger is original equipment. Include the model for aftermarket units.'],
        ['boost', 'Check for boost leaks and inspect couplers, clamps, vacuum lines and boost control.'],
      ] : []),
    ] },
    { title: 'Fuel system', items: [
      ['fuel', 'Use fresh fuel for your setup. Confirm race fuel availability with us ahead of time if needed.'],
      ['pressure', 'Record base fuel pressure or the measured supply pressure for an ECU-controlled system. Note any recent fuel system work.'],
      ...(flex ? [
        ['sensor', 'Verify the flex-fuel sensor wiring and ethanol content reading.'],
        remote ? ['blend', 'Confirm the starting fuel blend with EFItrix before your remote session.']
          : ['gas', 'Arrive with five gallons of 93 octane in the tank so we can start the flex-fuel tune on gasoline.'],
      ] : []),
    ] },
    remote ? { title: 'Remote session', items: [
      ...(!startup ? [['calibration', 'Have your current calibration file ready if available.']] : []),
      ['logs', 'Have recent idle and cruise logs ready. Wait for EFItrix approval before any wide-open-throttle testing.'],
      ['conditions', 'Note fuel type and age, ambient conditions and altitude.'],
      ['issue', 'For a drivability issue, record when it happens, including RPM, load, gear and coolant temperature.'],
    ] } : { title: 'At the shop', items: [
      [session === 1 ? 'awd' : 'hub', 'Read all three pages of the dyno waiver, mark ' +
        (session === 1 ? 'AWD chassis dyno' : 'Hub dyno') + ' and review the signing step after your vehicle checks.'],
    ] },
  ];
}
