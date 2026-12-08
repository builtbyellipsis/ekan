export const features = [
  { id: 1, title: 'A cue that suits you.', text: 'A line to step over, a steady beat, or a tap in the grip. EKAN is designed to adapt the cue to your preferences and walking rhythm. The aim is to keep the response familiar and easy to recognise, with immediate cueing handled locally by the cane controller.', parts: ['imu', 'foot_imu', 's3', 'pi', 'laser', 'buzzer', 'motor'] },
  { id: 2, title: 'Two perspectives. One stride.', text: 'Motion sensors in the cane and ankle strap work together to distinguish a moving hand from a paused step. The ankle sensor sends its own motion stream over Bluetooth, adding body movement to what the cane can observe. Timing and connection reliability still need bench testing.', parts: ['foot_imu', 'c3', 's3', 'imu', 'pi'] },
  { id: 3, title: 'Help within reach.', text: 'A suspected fall starts a local alert with time to cancel. Caregiver notifications are planned over Wi-Fi; delivery needs a connection. A manual SOS and cancel button keeps the intended interaction within reach, while the local alarm remains distinct from a request sent to a caregiver.', parts: ['foot_imu', 'imu', 's3', 'pi', 'buzzer', 'sos'] },
  { id: 4, title: 'See what changes.', text: 'Session summaries are planned to track cadence, pauses, and cue use, making changes in walking easier to discuss. The intention is a readable walking history rather than a dashboard of raw measurements, with session information stored on the onboard computer.', parts: ['foot_imu', 'c3', 'imu', 's3', 'pi', 'sd'] },
  { id: 5, title: 'Before a pause becomes a freeze.', text: 'An experimental approach uses movement patterns to explore earlier cueing. Freezing prediction still needs a trained model and clinical evaluation. The hardware view shows the proposed path from motion sensing to cue output; it does not represent a working prediction system or measured accuracy.', parts: ['foot_imu', 'c3', 'imu', 's3', 'pi', 'laser', 'motor', 'buzzer'] },
  { id: 6, title: 'A little more context.', text: 'Camera and distance sensing are intended to distinguish thresholds from obstacles, helping EKAN choose between a stepping cue and a caution signal. The design combines a wider scene view with nearby distance measurements. Its assistance remains experimental, and the optical alignment must be evaluated as the cane moves.', parts: ['camera', 'tof', 'pi', 's3', 'buzzer', 'motor'] },
];
export const featureLabels = ['Stepping cues', 'Sensor fusion', 'Fall alerts', 'Gait insights', 'Freezing prediction', 'Path awareness'];
export const team = [
 ['Krishna V. Barot', 'Product & User Experience', 'Turns everyday walking challenges into product requirements, cueing ideas, and caregiver support.', '/team/krishna.png'],
 ['Chirag Bhatia', 'CAD & Interactive Prototype', 'Builds the cane assembly, component placement, exploded views, and interactive callouts.', '/team/chirag.png'],
 ['Areen Chauhan', 'Electronics & Systems Design', 'Connects sensing, power, and cue hardware, and maintains the electronics parts list.', '/team/areen.png'],
 ['Subham Roy', 'Sensing & Software Design', 'Designs cane and wearable data flow for freezing prediction, fall alerts, and gait insights.', '/team/subham.png'],
];
export const milestones = [
  ['The need', 'Map the walking challenges and define where a cue can help.', 'Complete'],
  ['The design', 'Cane, ankle sensor, and component placement brought together.', 'Now'],
  ['The bench', 'Build the electronics. Check power, sensing, and cue timing.', 'Next'],
  ['The evaluation', 'Assess reliability and usability with specialist guidance.', 'Planned'],
  ['The refinement', 'Improve fit, comfort, and serviceability from what we learn.', 'Planned'],
];
export const problemCopy = [
 ['When the next step won’t come.', 'The intention to walk is there, but the feet briefly feel stuck. Starting a stride, turning in a small room, or approaching a doorway can interrupt an otherwise familiar journey. That pause can make a simple trip across the house feel uncertain. EKAN explores a clear external cue: a line to step over, a beat to follow, or a gentle tap in the hand.'],
 ['A threshold isn’t an obstacle.', 'A doorway and an object in the path call for different responses. At a threshold, a stepping cue may help someone move forward. A chair leg or bag ahead calls for caution and space to move around it. EKAN brings camera context and distance sensing into the design to explore that distinction, rather than treating every interruption as the same event.'],
 ['When balance gives way.', 'A loss of balance can leave someone needing help before they can reach a phone. The planned alert flow pairs cane and ankle motion, sounds a local warning, and leaves time to cancel a false alarm. A caregiver notification would depend on an available connection; the immediate local alert is part of the intended design.'],
 ['Walking changes day to day.', 'Walking rhythm and confidence can shift with fatigue, medication cycles, and surroundings. A short appointment may not capture those everyday variations. Simple summaries of cadence, pauses, and cue use could make patterns easier to recall and discuss, without asking someone to interpret streams of raw sensor readings.'],
];
