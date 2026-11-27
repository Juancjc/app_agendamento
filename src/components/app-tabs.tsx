import {NativeTabs} from 'expo-router/native-tabs';
import {useColorScheme} from 'react-native';
import {MaterialDesignIcons} from '@react-native-vector-icons/material-design-icons';

import {Colors} from '@/constants/theme';

type AppTabsProps = {
    especialista: boolean; // true = abas do especialista, false = abas do cliente
};

// Cliente:      Início | Consultas | Perfil
// Especialista: Início | Agenda | Clínica | Perfil
// "hidden" esconde a aba de quem não deve ver (e a rota também não abre).
export default function AppTabs({especialista}: AppTabsProps) {
    const scheme = useColorScheme();
    const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

    return (
        <NativeTabs
            backgroundColor={colors.background}
            indicatorColor={colors.backgroundElement}
            labelStyle={{selected: {color: colors.text}}}>

            <NativeTabs.Trigger name="home">
                <NativeTabs.Trigger.Label>Início</NativeTabs.Trigger.Label>
                <NativeTabs.Trigger.Icon
                    src={{
                        default: <NativeTabs.Trigger.VectorIcon family={MaterialDesignIcons} name="home-outline" />, // aba inativa
                        selected: <NativeTabs.Trigger.VectorIcon family={MaterialDesignIcons} name="home" />, // aba ativa
                    }}
                    renderingMode="template"
                />
            </NativeTabs.Trigger>

            {/* Só cliente */}
            <NativeTabs.Trigger name="consultas" hidden={especialista}>
                <NativeTabs.Trigger.Label>Consultas</NativeTabs.Trigger.Label>
                <NativeTabs.Trigger.Icon
                    src={{
                        default: <NativeTabs.Trigger.VectorIcon family={MaterialDesignIcons} name="calendar-check-outline" />,
                        selected: <NativeTabs.Trigger.VectorIcon family={MaterialDesignIcons} name="calendar-check" />,
                    }}
                    renderingMode="template"
                />
            </NativeTabs.Trigger>

            {/* Só especialista */}
            <NativeTabs.Trigger name="agenda" hidden={!especialista}>
                <NativeTabs.Trigger.Label>Agenda</NativeTabs.Trigger.Label>
                <NativeTabs.Trigger.Icon
                    src={{
                        default: <NativeTabs.Trigger.VectorIcon family={MaterialDesignIcons} name="calendar-clock-outline" />,
                        selected: <NativeTabs.Trigger.VectorIcon family={MaterialDesignIcons} name="calendar-clock" />,
                    }}
                    renderingMode="template"
                />
            </NativeTabs.Trigger>

            {/* Só especialista */}
            <NativeTabs.Trigger name="clinica" hidden={!especialista}>
                <NativeTabs.Trigger.Label>Clínica</NativeTabs.Trigger.Label>
                <NativeTabs.Trigger.Icon
                    src={{
                        default: <NativeTabs.Trigger.VectorIcon family={MaterialDesignIcons} name="hospital-box-outline" />,
                        selected: <NativeTabs.Trigger.VectorIcon family={MaterialDesignIcons} name="hospital-box" />,
                    }}
                    renderingMode="template"
                />
            </NativeTabs.Trigger>

            <NativeTabs.Trigger name="perfil">
                <NativeTabs.Trigger.Label>Perfil</NativeTabs.Trigger.Label>
                <NativeTabs.Trigger.Icon
                    src={{
                        default: <NativeTabs.Trigger.VectorIcon family={MaterialDesignIcons} name="account-circle-outline" />,
                        selected: <NativeTabs.Trigger.VectorIcon family={MaterialDesignIcons} name="account-circle" />,
                    }}
                    renderingMode="template"
                />
            </NativeTabs.Trigger>
        </NativeTabs>
    );
}
