// The native stack has no web renderer for transitions. The JS stack keeps the outgoing screen
// mounted, so pushes slide in from the right and going back slides the top screen out to the right.
export { Stack as AppStack } from 'expo-router/js-stack';
