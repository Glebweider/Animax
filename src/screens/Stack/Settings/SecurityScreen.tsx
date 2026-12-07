import { View } from 'react-native';
import globalStyles from '@Styles/index';
import { StatusBar } from 'expo-status-bar';

// Components
import BackButton from '@Components/buttons/Back';

// Utils
import { i18n } from '@Utils/localization';


const SecurityScreen = ({ navigation }: any) => {
    return (
        <View style={globalStyles.FullScreen}>
            <StatusBar style='light' />
            <BackButton navigation={navigation} text={i18n.t('profile.security')} />
        </View>
    );
};

export default SecurityScreen;