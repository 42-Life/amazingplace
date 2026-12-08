// KEYBOARD TEXT INPUT
// A drop-in replacement for React Native's TextInput, used by every form in the app.

import {forwardRef, type ComponentRef} from 'react';
import {Keyboard, TextInput, type TextInputProps} from 'react-native';

// Keep dismissal consistent across forms: single-line boxes close the keyboard on return,
// multiline boxes add a new line instead.
// {...props} comes last, so any screen can still override these defaults (the search bar sets its own).
// forwardRef passes a ref through to the real TextInput, so screens can still focus it.
const KeyboardTextInput = forwardRef<ComponentRef<typeof TextInput>, TextInputProps>(function KeyboardTextInput(props, ref) {
    return (
        <TextInput
            ref={ref}
            returnKeyType={props.multiline ? 'default' : 'done'}
            submitBehavior={props.multiline ? 'newline' : 'blurAndSubmit'}
            onSubmitEditing={Keyboard.dismiss}
            {...props}
        />
    );
});

export default KeyboardTextInput;
