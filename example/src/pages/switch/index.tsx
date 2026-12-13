import React from 'react';
import { CellGroup, Switch, Cell, DialogInstance, Dialog, ConfigProvider } from '@ray-js/smart-ui';
import { View } from '@ray-js/ray';
import { DemoBlock, DemoRow } from '@/components';
import Strings from '../../i18n';

export default function Demo() {
  const [value, onChange] = React.useState(true);
  const [valueAsync, setValueAsync] = React.useState(true);

  const onChange2 = ({ detail }) => {
    DialogInstance.confirm({
      context: this,
      title: Strings.getLang('prompt'),
      message: Strings.getLang('doYouWantToToggleTheSwitch'),
    }).then(() => {
      setValueAsync(detail);
    });
  };
  return (
    <View>
      <Dialog id="smart-dialog" />
      <DemoBlock padding title={Strings.getLang('basicUsage')}>
        <DemoRow>
          <View>
            <Switch
              checked={value}
              onChange={event => {
                onChange(event.detail);
              }}
            />
          </View>
          <View style={{ marginLeft: 24 }}>
            <Switch
              checked={!value}
              onChange={event => {
                onChange(event.detail);
              }}
            />
          </View>
        </DemoRow>
      </DemoBlock>
      <DemoBlock padding title={Strings.getLang('switchLabel')}>
        <DemoRow>
          <View>
            <Switch
              checked={value}
              activeText={Strings.getLang('switchLabel_on')}
              inactiveText={Strings.getLang('switchLabel_off')}
              onChange={event => {
                onChange(event.detail);
              }}
            />
          </View>
          <View style={{ marginLeft: 24 }}>
            <Switch
              checked={!value}
              activeText={Strings.getLang('switchLabel_on')}
              inactiveText={Strings.getLang('switchLabel_off')}
              onChange={event => {
                onChange(event.detail);
              }}
            />
          </View>
        </DemoRow>
        <ConfigProvider
          themeVars={{
            switchLabelFontSize: '10px',
          }}
        >
          <View
            style={{
              marginTop: 32,
            }}
          >
            <DemoRow>
              <View>
                <Switch
                  checked={value}
                  activeText={Strings.getLang('show')}
                  inactiveText={Strings.getLang('hide')}
                  onChange={event => {
                    onChange(event.detail);
                  }}
                />
              </View>
              <View style={{ marginLeft: 24 }}>
                <Switch
                  checked={!value}
                  activeText={Strings.getLang('show')}
                  inactiveText={Strings.getLang('hide')}
                  onChange={event => {
                    onChange(event.detail);
                  }}
                />
              </View>
            </DemoRow>
          </View>
        </ConfigProvider>
      </DemoBlock>
      <DemoBlock padding title={Strings.getLang('disable')}>
        <Switch checked={value} disabled />
      </DemoBlock>
      <DemoBlock padding title={Strings.getLang('loading')}>
        <Switch checked={value} loading />
      </DemoBlock>
      <DemoBlock padding title={Strings.getLang('customSize')}>
        <Switch checked={value} size="24px" loading />
      </DemoBlock>
      <DemoBlock padding title={Strings.getLang('customColor')}>
        <Switch
          checked={value}
          size="24px"
          loading
          activeColor="#07c160"
          inactiveColor="#ee0a24"
          onChange={event => {
            onChange(event.detail);
          }}
        />
      </DemoBlock>
      <DemoBlock padding title={Strings.getLang('gradientColor')}>
        <Switch
          checked={value}
          size="24px"
          loading
          activeColor="linear-gradient(to right, #ff7e5f, #987AFF)"
          inactiveColor="linear-gradient(to right, #407e5f, #841AFF)"
          onChange={event => {
            onChange(event.detail);
          }}
        />
      </DemoBlock>
      <DemoBlock padding title={Strings.getLang('asyncControl')}>
        <Switch checked={valueAsync} onChange={onChange2} />
      </DemoBlock>
      <DemoBlock padding title={Strings.getLang('stopBubbling')}>
        <Switch
          checked={value}
          onChange={event => {
            onChange(event.detail);
          }}
          stopClickPropagation
        />
      </DemoBlock>
      <DemoBlock padding title={Strings.getLang('listUsage')}>
        <CellGroup>
          <Cell title={Strings.getLang('title')}>
            <Switch
              checked={value}
              onChange={event => {
                onChange(event.detail);
              }}
            />
          </Cell>
        </CellGroup>
      </DemoBlock>
    </View>
  );
}
