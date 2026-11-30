import {forwardRef, type ComponentRef} from 'react';
import {Keyboard, TextInput, type TextInputProps} from 'react-native';

// Keep dismissal consistent across forms: single-line boxes close the keyboard on return,
// multiline boxes add a new line instead.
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
